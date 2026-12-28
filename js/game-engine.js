// ============================================================
// PROJECT RESURGENCE: THE SILENT ZONE — Core Game Engine
// ============================================================

const GameEngine = {
    state: null,
    shelterTestSnapshot: null,

    startShelterTest() {
        if (!this.state || this.shelterTestSnapshot) return false;
        this.shelterTestSnapshot = this.state;
        this.state = JSON.parse(JSON.stringify(this.state));
        this.state.shelter = {
            windowsPatched: 0, maxWindows: 3, patchedWindows: [],
            debrisCleaned: 0, upgrades: {}, raidRisk: 60
        };
        Storage.temporary = true;
        this.refillShelterTest();
        return true;
    },

    refillShelterTest() {
        if (!this.shelterTestSnapshot) return false;
        const needed = { wood: 6 };
        for (const upgrade of Object.values(DATA.shelterUpgrades)) {
            for (const [resource, amount] of Object.entries(upgrade.cost)) {
                needed[resource] = (needed[resource] || 0) + amount;
            }
        }
        for (const [resource, amount] of Object.entries(needed)) {
            const missing = amount - Character.getResourceCount(this.state.character, resource);
            if (missing <= 0) continue;
            const itemId = Object.keys(DATA.items).find(id =>
                DATA.items[id].type === "material" && DATA.items[id].resource === resource);
            if (itemId && Character.addItem(this.state.character, itemId)) {
                this.state.character.inventory.at(-1).amount = missing;
            }
        }
        this.state.ap = this.state.maxAP;
        return true;
    },

    endShelterTest() {
        if (!this.shelterTestSnapshot) return false;
        this.state = this.shelterTestSnapshot;
        this.shelterTestSnapshot = null;
        Storage.temporary = false;
        return true;
    },

    newGame() {
        this.endShelterTest();
        const character = Character.generate();
        this.state = {
            character,
            day: 1,
            timeOfDay: "day",    // "day" | "night"
            ap: 24,
            maxAP: 24,
            shelter: {
                windowsPatched: 0,
                maxWindows: 3,
                patchedWindows: [],
                debrisCleaned: 0,
                upgrades: {},      // upgradeId: true
                raidRisk: 60,      // base %
            },
            resources: {},       // tracked via character.inventory
            log: [],             // life log entries
            daysFed: 0,
            daysHydrated: 0,
            mutationCountdown: -1,
            gameOver: false,
            gameOverReason: null,
            totalKills: 0,
            totalScavenges: 0,
            totalDaysAlive: 0,
            currentRegion: "desolated_town",
            started: Date.now(),
        };

        // Opening narrative
        this.addLog(`Day 1: The sirens stopped. You found an empty townhouse on the edge of town. The windows are broken and the rooms are cold.`, true);
        this.addLog(`You are ${character.name}, age ${character.age}. ${character.professionFlavor}`, true);

        Storage.saveGame(this.state);
        return this.state;
    },

    loadGame() {
        this.endShelterTest();
        const saved = Storage.loadGame();
        if (saved) {
            this.state = saved;
            this.updateTimeOfDay();
            this.trimLog();
            return true;
        }
        return false;
    },

    trimLog() {
        const log = this.state.log;
        if (log.length <= 200) return;
        const older = log.slice(0, -150);
        const important = older.filter(entry => entry.important ||
            /\[DEATH\]|: Built |THE CHANGE IS COMPLETE|^Day 1: The sirens stopped|^Survived /.test(entry.text || ""));
        this.state.log = [...important.slice(-50), ...log.slice(-150)];
    },

    addLog(entry, important = false) {
        this.state.log.push({
            text: entry,
            day: this.state.day,
            time: this.state.timeOfDay,
            timestamp: Date.now(),
            ...(important ? { important: true } : {})
        });
        this.trimLog();
    },

    getLocation(locId) {
        return DATA.locations[locId] || DATA.locationsExtra[locId] || null;
    },

    // ── Crafting ─────────────────────────────────────────────
    craftItem(recipeId) {
        if (!this.state.shelter.upgrades.improvised_bench) {
            return { success: false, reason: "Build an Improvised Bench to craft." };
        }
        const recipe = DATA.craftingRecipes[recipeId];
        if (!recipe) return { success: false, reason: "Recipe not found." };
        if (this.state.ap < recipe.apCost) return { success: false, reason: "Need more AP." };

        for (const [itemId, qty] of Object.entries(recipe.ingredients)) {
            const count = Character.getItemCount(this.state.character, itemId);
            const needed = Character.getItemCost(itemId, qty);
            if (count < needed) {
                const itemName = DATA.items[itemId]?.name || itemId;
                return { success: false, reason: `Need ${needed} ${itemName} (have ${count}).` };
            }
        }
        Character.consumeItems(this.state.character, recipe.ingredients);

        // Add crafted item
        this.state.ap -= recipe.apCost;
        this.updateTimeOfDay();
        Character.addItem(this.state.character, recipe.result);
        this.addLog(`Day ${this.state.day}: Crafted ${recipe.name}.`);
        this.save();
        return { success: true, item: recipe.name };
    },

    // ── Trading ──────────────────────────────────────────────
    executeTrade(tradeEncId, tradeIndex) {
        const tradeEnc = DATA.tradeEncounters[tradeEncId];
        if (!tradeEnc) return { success: false, reason: "Trade not found." };
        const trade = tradeEnc.trades[tradeIndex];
        if (!trade) return { success: false, reason: "Trade option not found." };

        // Check player has enough items
        const costs = { [trade.give]: trade.giveQty };
        if (!Character.canAffordItems(this.state.character, costs)) {
            return { success: false, reason: `Not enough ${DATA.items[trade.give]?.name || trade.give}.` };
        }

        // Remove given items
        Character.consumeItems(this.state.character, costs);

        // Add received items
        for (let i = 0; i < trade.receiveQty; i++) {
            Character.addItem(this.state.character, trade.receive);
        }

        const result = {
            success: true,
            gave: `${trade.giveQty}x ${DATA.items[trade.give]?.name || trade.give}`,
            received: `${trade.receiveQty}x ${DATA.items[trade.receive]?.name || trade.receive}`,
            afterText: tradeEnc.afterText,
            ambush: false,
            ambushDamage: 0,
        };

        this.addLog(`Day ${this.state.day}: Traded ${result.gave} for ${result.received}.`);

        // Post-trade danger
        if (tradeEnc.dangerAfter && Math.random() * 100 < (tradeEnc.ambushChance || 0)) {
            const dmg = tradeEnc.ambushDamage || 10;
            Character.applyDamage(this.state.character, dmg);
            result.ambush = true;
            result.ambushDamage = dmg;
            this.addLog(`Day ${this.state.day}: [!] Ambushed after the trade! (-${dmg} Health)`);
        }

        if (!this.state.character.alive) this.triggerGameOver();
        this.save();
        return result;
    },

    // ── Region Travel ────────────────────────────────────────
    travelToRegion(regionId) {
        const region = DATA.regions[regionId];
        if (!region) return { success: false, reason: "Region not found." };
        if (this.state.currentRegion === regionId) return { success: false, reason: "You are already here." };
        if (this.state.ap < region.travelAP) return { success: false, reason: `Need ${region.travelAP} AP to travel.` };

        this.state.ap -= region.travelAP;
        this.updateTimeOfDay();
        this.state.currentRegion = regionId;
        this.addLog(`Day ${this.state.day}: Traveled to ${region.name}. (Cost ${region.travelAP} AP)`);
        this.save();
        return { success: true, region: region.name };
    },


    canSpendAP(cost) {
        return this.state.ap >= cost;
    },

    updateTimeOfDay() {
        this.state.timeOfDay = this.state.ap <= this.state.maxAP / 2 ? "night" : "day";
    },

    adjustStress(amount) {
        const character = this.state.character;
        character.stress = Math.max(0, Math.min(100, (character.stress || 0) + amount));
        return character.stress;
    },

    spendAP(cost) {
        if (this.state.ap < cost) return false;
        this.state.ap -= cost;
        if (this.state.ap <= 0) {
            this.state.ap = 0;
        }
        this.updateTimeOfDay();
        this.save();
        return true;
    },

    // ── Shelter Actions ───────────────────────────────────────
    cleanDebris() {
        if (!this.canSpendAP(4)) return { success: false, reason: "Need more AP" };
        this.spendAP(4);
        this.state.shelter.debrisCleaned++;

        const found = [];
        const action = DATA.shelterActions.clean_debris;
        for (const drop of action.loot) {
            if (Math.random() * 100 < drop.chance) {
                Character.addItem(this.state.character, drop.item);
                const item = DATA.items[drop.item];
                found.push(item ? item.name : drop.item);
            }
        }

        let logText = `Day ${this.state.day}: Cleared debris from the shelter.`;
        if (found.length > 0) {
            logText += ` Found: ${found.join(", ")}.`;
        } else {
            logText += ` Nothing useful turned up.`;
        }
        this.addLog(logText);
        this.save();
        return { success: true, found, log: logText };
    },

    getPatchedWindows() {
        const shelter = this.state.shelter;
        return Array.isArray(shelter.patchedWindows) ? shelter.patchedWindows :
            Array.from({ length: shelter.windowsPatched }, (_, i) => i + 1);
    },

    patchWindow(windowIndex) {
        if (!this.canSpendAP(6)) return { success: false, reason: "Need more AP" };
        if (this.state.shelter.windowsPatched >= this.state.shelter.maxWindows) {
            return { success: false, reason: "All windows are boarded up" };
        }
        const patched = this.getPatchedWindows();
        const index = windowIndex ?? Array.from({ length: this.state.shelter.maxWindows }, (_, i) => i + 1)
            .find(i => !patched.includes(i));
        if (!Number.isInteger(index) || index < 1 || index > this.state.shelter.maxWindows || patched.includes(index)) {
            return { success: false, reason: "This window is already boarded or unavailable" };
        }
        const cost = { wood: 2 };
        if (!Character.canAfford(this.state.character, cost)) {
            return { success: false, reason: "Need 2 Wood" };
        }

        this.spendAP(6);
        Character.consumeResources(this.state.character, cost);
        this.state.shelter.windowsPatched++;
        this.state.shelter.patchedWindows = [...patched, index];
        this.state.shelter.raidRisk = Math.max(0, this.state.shelter.raidRisk - 10);

        const logText = `Day ${this.state.day}: Boarded up a window.`;
        this.addLog(logText);
        this.save();
        return { success: true, log: logText };
    },

    rest() {
        const apCost = 8;
        if (!this.canSpendAP(apCost)) return { success: false, reason: "Need more AP" };
        this.spendAP(apCost);

        let healthGain = 10;
        let sanityGain = 8;

        // Bed roll bonus
        if (this.state.shelter.upgrades.bed_roll) {
            healthGain = Math.floor(healthGain * 1.5);
            sanityGain = Math.floor(sanityGain * 1.5);
        }

        this.state.character.health = Math.min(this.state.character.maxHealth, this.state.character.health + healthGain);
        Character.applySanityChange(this.state.character, sanityGain);
        this.adjustStress(-10);

        const logText = `Day ${this.state.day}: Rested. (+${healthGain} Health, +${sanityGain} Sanity)`;
        this.addLog(logText);
        this.save();
        return { success: true, healthGain, sanityGain, log: logText };
    },

    // ── Crafting / Upgrades ───────────────────────────────────
    buildUpgrade(upgradeId) {
        const upgrade = DATA.shelterUpgrades[upgradeId];
        if (!upgrade) return { success: false, reason: "Upgrade not found" };
        if (this.state.shelter.upgrades[upgradeId]) return { success: false, reason: "Already built" };
        if (upgrade.requires && !this.state.shelter.upgrades[upgrade.requires]) {
            return { success: false, reason: `Requires ${DATA.shelterUpgrades[upgrade.requires].name}` };
        }
        if (!this.canSpendAP(upgrade.apCost)) return { success: false, reason: "Need more AP" };
        if (!Character.canAfford(this.state.character, upgrade.cost)) {
            const missing = [];
            for (const [res, amt] of Object.entries(upgrade.cost)) {
                const have = Character.getResourceCount(this.state.character, res);
                if (have < amt) missing.push(`${amt - have} more ${res}`);
            }
            return { success: false, reason: `Need: ${missing.join(", ")}` };
        }

        this.spendAP(upgrade.apCost);
        Character.consumeResources(this.state.character, upgrade.cost);
        this.state.shelter.upgrades[upgradeId] = true;

        // Apply special effects
        if (upgrade.raidReduction) {
            this.state.shelter.raidRisk = Math.max(0, this.state.shelter.raidRisk - upgrade.raidReduction);
        }

        const logText = `Day ${this.state.day}: Built ${upgrade.name}. ${upgrade.description}`;
        this.addLog(logText, true);
        this.save();
        return { success: true, log: logText };
    },

    // ── Day Cycle ─────────────────────────────────────────────
    endDay() {
        // Consume food & water
        let hungerLoss = 15;
        let thirstLoss = 20;
        this.state.character.hunger = Math.max(0, this.state.character.hunger - hungerLoss);
        this.state.character.thirst = Math.max(0, this.state.character.thirst - thirstLoss);

        // Starvation
        if (this.state.character.hunger <= 0) {
            this.adjustStress(5);
            Character.applyDamage(this.state.character, 10);
            Character.applySanityChange(this.state.character, -5);
            this.addLog(`Night ${this.state.day}: Hunger took its toll. (-10 Health, -5 Sanity)`);
        }

        // Dehydration
        if (this.state.character.thirst <= 0) {
            this.adjustStress(5);
            Character.applyDamage(this.state.character, 15);
            Character.applySanityChange(this.state.character, -3);
            this.addLog(`Night ${this.state.day}: Dehydration set in. (-15 Health, -3 Sanity)`);
        }

        if ((this.state.character.stress || 0) >= 70) {
            Character.applySanityChange(this.state.character, -2);
            this.addLog(`Night ${this.state.day}: High stress reduced Sanity by 2.`);
        }

        // Window exposure
        const unpatchedWindows = this.state.shelter.maxWindows - this.state.shelter.windowsPatched;
        if (unpatchedWindows > 0) {
            const sicknessRoll = Math.random() * 100;
            if (sicknessRoll < unpatchedWindows * 15) {
                Character.applyDamage(this.state.character, 5);
                this.addLog(`Night ${this.state.day}: The cold through the broken windows cost you 5 Health.`);
            }
        }

        // Mutation sanity drain
        const mutTier = Character.getMutationTier(this.state.character);
        if (mutTier && mutTier.sanityDrain > 0) {
            Character.applySanityChange(this.state.character, -mutTier.sanityDrain);
            this.addLog(`Night ${this.state.day}: ${mutTier.name}. ${mutTier.description} (-${mutTier.sanityDrain} Sanity)`);
        }

        // Mutation countdown
        if (this.state.character.infection >= 90 && this.state.character.infection < 100) {
            if (this.state.mutationCountdown < 0) {
                this.state.mutationCountdown = 3;
                this.addLog(`Night ${this.state.day}: The Change has begun. ${this.state.mutationCountdown} days remain.`);
            } else {
                this.state.mutationCountdown--;
                if (this.state.mutationCountdown <= 0) {
                    this.state.character.infection = 100;
                    Character.applyInfection(this.state.character, 0); // trigger check
                    this.addLog(`Night ${this.state.day}: The Change is complete.`, true);
                } else {
                    this.addLog(`Night ${this.state.day}: ${this.state.mutationCountdown} days remain before The Change is complete.`);
                }
            }
        }

        // Daily resources from upgrades
        if (this.state.shelter.upgrades.rain_collector) {
            Character.addItem(this.state.character, "dirty_water");
            this.addLog(`Night ${this.state.day}: The rain collector gathered some dirty water.`);
        }
        if (this.state.shelter.upgrades.herb_garden && Math.random() > 0.5) {
            Character.addItem(this.state.character, "herbs");
            this.addLog(`Night ${this.state.day}: The herb garden produced some medicinal herbs.`);
        }

        // Night event
        const nightEvent = DATA.nightEvents[Math.floor(Math.random() * DATA.nightEvents.length)];
        this.addLog(`Night ${this.state.day}: ${nightEvent.text}`);
        if (nightEvent.sanityEffect) {
            Character.applySanityChange(this.state.character, nightEvent.sanityEffect);
        }

        // Raid check
        const raidChance = this.state.shelter.raidRisk;
        if (Math.random() * 100 < raidChance) {
            const raidEvent = DATA.raidEvents[Math.floor(Math.random() * DATA.raidEvents.length)];
            this.addLog(`Night ${this.state.day}: [RAID] ${raidEvent.text}`);
            if (raidEvent.stolenItems > 0) {
                for (let i = 0; i < raidEvent.stolenItems && this.state.character.inventory.length > 0; i++) {
                    const randIdx = Math.floor(Math.random() * this.state.character.inventory.length);
                    const stolen = this.state.character.inventory.splice(randIdx, 1)[0];
                    this.addLog(`  Lost: ${stolen.name}`);
                }
            }
            if (raidEvent.damage) Character.applyDamage(this.state.character, raidEvent.damage);
            if (raidEvent.infection) Character.applyInfection(this.state.character, raidEvent.infection);
        }

        // Check death
        if (!this.state.character.alive) {
            this.triggerGameOver();
            this.save();
            return;
        }

        // Advance day
        this.state.day++;
        this.state.totalDaysAlive = this.state.day;
        this.state.ap = this.state.maxAP;
        this.state.timeOfDay = "day";

        // Daily flavor
        if (Math.random() > 0.5) {
            const flavor = DATA.dailyFlavor[Math.floor(Math.random() * DATA.dailyFlavor.length)];
            this.addLog(`Day ${this.state.day}: ${flavor}`);
        }

        this.save();
    },

    // ── Scavenging ────────────────────────────────────────────
    travelToLocation(locationId) {
        const location = this.getLocation(locationId);
        if (!location) return { success: false, reason: "Location not found" };
        if (!this.canSpendAP(location.travelAP)) return { success: false, reason: "Not enough AP to travel" };

        this.spendAP(location.travelAP);
        this.state.totalScavenges++;

        // Select encounter
        const encounterId = location.encounters[Math.floor(Math.random() * location.encounters.length)];
        const encounter = DATA.encounters[encounterId];

        this.addLog(`Day ${this.state.day}: Ventured to the ${location.name}. ${location.flavor}`);
        this.save();

        return {
            success: true,
            encounter,
            encounterId,
            location,
            locationId,
        };
    },

    getChoiceOdds(choice) {
        let chance = 50;
        let ammo = null;
        if (choice.stat) {
            const character = this.state.character;
            const statValue = Character.getStatWithMutations(character, choice.stat);
            chance = (100 - choice.baseDifficulty) + (statValue * 5);
            const weapon = Character.getEquippedWeapon(character);
            if (choice.stat === "strength" && weapon) {
                if (weapon.isGun && weapon.ammoType) {
                    const amount = weapon.ammoPerShot || 1;
                    if (Character.getAmmoCount(character, weapon.ammoType) >= amount) {
                        ammo = { type: weapon.ammoType, amount };
                        chance += weapon.combatBonus || 0;
                    } else {
                        chance += weapon.noAmmoBonus || 3;
                    }
                } else {
                    chance += weapon.combatBonus || 0;
                }
            }
            if (choice.stat === "dexterity") {
                const flashlight = character.inventory.find(i => i.id === "flashlight");
                if (flashlight) chance += flashlight.scavengeBonus || 0;
                const lockpick = character.inventory.find(i => i.id === "lockpick");
                if (lockpick) chance += lockpick.scavengeBonus || 0;
            }
            const tier = Character.getMutationTier(character);
            if (tier && tier.effect) {
                if (tier.effect.scavengeBonus) chance += tier.effect.scavengeBonus;
                if (this.state.timeOfDay === "night" && tier.effect.nightBonus) chance += tier.effect.nightBonus;
                if (tier.effect.combatBonus && choice.stat === "strength") chance += tier.effect.combatBonus;
            }
            chance = Math.max(5, Math.min(95, chance));
        }
        return { chance, ammo };
    },

    getChoiceRequirement(choice) {
        const character = this.state.character;
        if (choice.apCost && !this.canSpendAP(choice.apCost)) return "Need more AP.";
        if (choice.cost && !Character.canAffordItems(character, { [choice.cost]: 1 })) {
            return `Requires ${DATA.items[choice.cost]?.name || choice.cost}.`;
        }
        if (choice.requiresWeapon && !Character.getEquippedWeapon(character)) return "You need a weapon!";
        if (choice.requiresResource) {
            const costs = typeof choice.requiresResource === "string"
                ? { [choice.requiresResource]: 1 } : choice.requiresResource;
            if (!Character.canAfford(character, costs)) return "Not enough resources.";
        }
        return null;
    },

    resolveEncounterChoice(locationId, encounterId, choiceId) {
        const location = this.getLocation(locationId);
        const encounter = DATA.encounters[encounterId];
        const choice = encounter?.choices.find(c => c.id === choiceId);
        if (!choice) return { success: false, reason: "Choice not found" };

        const result = { success: true, outcome: "", loot: [], damage: 0, infection: 0, sanity: 0 };

        const requirement = this.getChoiceRequirement(choice);
        if (requirement) return { success: false, reason: requirement };
        if (choice.apCost) this.spendAP(choice.apCost);
        if (choice.cost) Character.consumeItems(this.state.character, { [choice.cost]: 1 });

        // Safe retreat
        if (choice.safe) {
            result.outcome = "retreat";
            this.addLog(`Day ${this.state.day}: Left the encounter safely.`);
            if (choice.sanityLoss) {
                Character.applySanityChange(this.state.character, -choice.sanityLoss);
                result.sanity = -choice.sanityLoss;
                this.addLog(`  Walking away cost ${choice.sanityLoss} Sanity.`);
            }
            if (choice.sanityGain) {
                Character.applySanityChange(this.state.character, choice.sanityGain);
                result.sanity = choice.sanityGain;
            }
            if (!this.state.character.alive) this.triggerGameOver();
            this.save();
            return result;
        }

        const odds = this.getChoiceOdds(choice);
        const successChance = odds.chance;
        if (odds.ammo) Character.consumeAmmo(this.state.character, odds.ammo.type, odds.ammo.amount);

        const roll = Math.random() * 100;
        const succeeded = roll < successChance;

        if (succeeded) {
            result.outcome = "success";

            // Peaceful resolve — no loot, but no fight
            if (choice.peacefulResolve) {
                this.addLog(`Day ${this.state.day}: Talked your way out of the encounter.`);
                Character.applySanityChange(this.state.character, 3);
                result.sanity = 3;
                this.save();
                return result;
            }

            if (choice.successLoot) {
                // Roll loot from location table
                const lootCount = choice.bonusLoot ? 3 : 2;
                for (let i = 0; i < lootCount; i++) {
                    for (const drop of location.lootTable) {
                        if (Math.random() * 100 < drop.chance) {
                            Character.addItem(this.state.character, drop.item);
                            const item = DATA.items[drop.item];
                            result.loot.push(item ? item.name : drop.item);
                            break;
                        }
                    }
                }
            }

            if (choice.rewardItem) {
                Character.addItem(this.state.character, choice.rewardItem);
                const item = DATA.items[choice.rewardItem];
                result.loot.push(item ? item.name : choice.rewardItem);
            }

            if (choice.sanityGain) {
                Character.applySanityChange(this.state.character, choice.sanityGain);
                result.sanity = choice.sanityGain;
            }

            let logText = `Day ${this.state.day}: Succeeded. (${successChance.toFixed(0)}% chance)`;
            if (result.loot.length > 0) logText += ` Found: ${result.loot.join(", ")}.`;
            if (result.sanity > 0) logText += ` (+${result.sanity} Sanity)`;
            this.addLog(logText);

            // Noise alert — risk of attracting shamblers
            if (choice.noiseAlert && Math.random() < 0.35) {
                const noiseDmg = 10;
                Character.applyDamage(this.state.character, noiseDmg);
                result.damage += noiseDmg;
                this.addLog(`Day ${this.state.day}: The noise attracted a shambler! It got a hit in before you drove it off. (-${noiseDmg} Health)`);
            }

            if (choice.stat === "strength" && encounter.enemyDanger > 0) {
                this.state.totalKills++;
            }

        } else {
            result.outcome = "failure";
            this.adjustStress(5);

            if (choice.failDamage) {
                Character.applyDamage(this.state.character, choice.failDamage);
                result.damage = choice.failDamage;
            }
            if (choice.failInfection) {
                Character.applyInfection(this.state.character, choice.failInfection);
                result.infection = choice.failInfection;
            }

            let logText = `Day ${this.state.day}: Failed. (${successChance.toFixed(0)}% chance)`;
            if (result.damage > 0) logText += ` Took ${result.damage} damage.`;
            if (result.infection > 0) logText += ` Infection +${result.infection}%.`;
            this.addLog(logText);
        }

        // Check death
        if (!this.state.character.alive) {
            this.triggerGameOver();
        }

        this.save();
        return result;
    },

    // ── Consumables ───────────────────────────────────────────
    useItem(itemId) {
        const item = this.state.character.inventory.find(i => i.id === itemId);
        if (!item) return { success: false, reason: "Item not found" };

        const result = { success: true, effects: [] };

        if (item.type === "food") {
            if (item.requiresCooking && !this.state.shelter.upgrades.alcohol_stove) {
                return { success: false, reason: "Build an Alcohol Stove to cook this first." };
            }
            this.state.character.hunger = Math.min(this.state.character.maxHunger, this.state.character.hunger + item.hungerRestore);
            result.effects.push(`+${item.hungerRestore} Hunger`);

            if (item.infectionRisk && !this.state.shelter.upgrades.alcohol_stove) {
                const infRoll = Math.random() * 100;
                if (infRoll < item.infectionRisk * 2) {
                    Character.applyInfection(this.state.character, item.infectionRisk);
                    result.effects.push(`+${item.infectionRisk}% Infection (food poisoning!)`);
                }
            }

            Character.removeItem(this.state.character, itemId);
            this.addLog(`Day ${this.state.day}: Consumed ${item.name}. ${result.effects.join(", ")}`);
        }
        else if (item.type === "water") {
            if (item.infectionRisk && !this.state.shelter.upgrades.water_filter) {
                const infRoll = Math.random() * 100;
                if (infRoll < item.infectionRisk * 3) {
                    Character.applyInfection(this.state.character, item.infectionRisk);
                    result.effects.push(`+${item.infectionRisk}% Infection (contaminated water!)`);
                }
            }
            this.state.character.thirst = Math.min(this.state.character.maxThirst, this.state.character.thirst + item.thirstRestore);
            result.effects.push(`+${item.thirstRestore} Thirst`);
            Character.removeItem(this.state.character, itemId);
            this.addLog(`Day ${this.state.day}: Drank ${item.name}. ${result.effects.join(", ")}`);
        }
        else if (item.type === "medical") {
            if (item.healAmount) {
                this.state.character.health = Math.min(this.state.character.maxHealth, this.state.character.health + item.healAmount);
                result.effects.push(`+${item.healAmount} Health`);
            }
            if (item.sanityRestore) {
                Character.applySanityChange(this.state.character, item.sanityRestore);
                result.effects.push(`+${item.sanityRestore} Sanity`);
            }
            if (item.infectionCure) {
                this.state.character.infection = Math.max(0, this.state.character.infection - item.infectionCure);
                if (this.state.character.infection < 90) this.state.mutationCountdown = -1;
                result.effects.push(`-${item.infectionCure}% Infection`);
            }
            Character.removeItem(this.state.character, itemId);
            this.addLog(`Day ${this.state.day}: Used ${item.name}. ${result.effects.join(", ")}`);
        }
        else {
            return { success: false, reason: "This item cannot be used here" };
        }

        if (!this.state.character.alive) this.triggerGameOver();
        this.save();
        return result;
    },

    boilWater() {
        if (!this.state.shelter.upgrades.alcohol_stove) {
            return { success: false, reason: "Build an Alcohol Stove to boil water" };
        }
        if (!this.canSpendAP(2)) return { success: false, reason: "Need more AP" };
        if (!Character.hasItem(this.state.character, "dirty_water")) {
            return { success: false, reason: "No dirty water to boil" };
        }

        this.spendAP(2);
        Character.removeItem(this.state.character, "dirty_water");
        Character.addItem(this.state.character, "water_bottle");
        this.addLog(`Day ${this.state.day}: Boiled dirty water into clean drinking water.`);
        this.save();
        return { success: true };
    },

    // ── Game Over ─────────────────────────────────────────────
    triggerGameOver() {
        this.state.gameOver = true;
        this.state.gameOverReason = this.state.character.causeOfDeath || "unknown";
        const reasons = {
            injuries: "succumbed to injuries",
            madness: "lost their grip on reality",
            turned: "turned into one of them",
            unknown: "perished in the wasteland"
        };
        const reasonText = reasons[this.state.gameOverReason] || reasons.unknown;
        this.addLog(`\n[DEATH] ${this.state.character.name} ${reasonText} on Day ${this.state.day}.`, true);
        this.addLog(`Survived ${this.state.day} days. Scavenged ${this.state.totalScavenges} times. ${this.state.totalKills} hostiles defeated.`, true);
        Storage.deleteSave();
    },

    save() {
        if (this.state && !this.state.gameOver) Storage.saveGame(this.state);
    }
};
