const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

function createGame() {
    const values = new Map();
    const localStorage = {
        getItem: key => values.has(key) ? values.get(key) : null,
        setItem: (key, value) => values.set(key, String(value)),
        removeItem: key => values.delete(key),
        clear: () => values.clear()
    };
    const context = vm.createContext({ localStorage, console });
    for (const file of ['data.js', 'storage.js', 'character.js', 'game-engine.js']) {
        const source = fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
        vm.runInContext(source, context, { filename: file });
    }
    return { ...vm.runInContext('({ DATA, Storage, Character, GameEngine, Math })', context), localStorage };
}

const tests = {
    '1': () => {
        const { DATA, Character } = createGame();
        const professions = Object.entries(DATA.professions);
        let checked = 0;
        for (const [key, profession] of professions) {
            DATA.professions = { [key]: profession };
            const character = Character.generate();
            const first = character.inventory.find(item => item.type === 'weapon');
            assert.equal(character.equipped, first ? first.id : null, key);
            if (first) checked++;
        }
        assert.ok(checked > 0);
    },
    '2': () => {
        for (const cause of ['injuries', 'madness', 'turned']) {
            const { GameEngine, Storage, Math, localStorage } = createGame();
            Math.random = () => 0.99;
            const state = GameEngine.newGame();
            const c = state.character;
            state.shelter.raidRisk = 0;
            state.shelter.windowsPatched = state.shelter.maxWindows;
            if (cause === 'injuries') { c.health = 1; c.hunger = 0; }
            if (cause === 'madness') { c.sanity = 1; c.hunger = 0; }
            if (cause === 'turned') { c.infection = 90; state.mutationCountdown = 1; }
            GameEngine.endDay();
            assert.equal(state.gameOverReason, cause);
            assert.equal(Storage.hasSave(), false);
            assert.equal(localStorage.getItem(Storage.SAVE_KEY), null);
            localStorage.setItem(Storage.SAVE_KEY, JSON.stringify(state));
            assert.equal(Storage.loadGame(), null);
            assert.equal(Storage.hasSave(), false);
        }
        const { GameEngine, Storage, Character, Math, DATA } = createGame();
        const state = GameEngine.newGame();
        state.character.infection = 99;
        Character.addItem(state.character, 'dirty_water');
        Math.random = () => 0;
        GameEngine.useItem('dirty_water');
        assert.equal(state.gameOver, true);
        assert.equal(Storage.hasSave(), false);

        const next = GameEngine.newGame();
        next.character.health = 1;
        DATA.encounters.test = { choices: [{ id: 'test', failDamage: 2 }] };
        Math.random = () => 0.99;
        GameEngine.resolveEncounterChoice('pharmacy', 'test', 'test');
        assert.equal(next.gameOver, true);
        assert.equal(Storage.hasSave(), false);
    },
    '3': () => {
        const { DATA, GameEngine, Character, Storage, Math } = createGame();
        const state = GameEngine.newGame();
        state.character.health = 1;
        state.character.inventory = [];
        Character.addItem(state.character, 'energy_bar');
        DATA.tradeEncounters.test = {
            trades: [{ give: 'energy_bar', giveQty: 1, receive: 'water_bottle', receiveQty: 1 }],
            dangerAfter: true, ambushChance: 100, ambushDamage: 2
        };
        Math.random = () => 0;
        const result = GameEngine.executeTrade('test', 0);
        assert.equal(result.ambush, true);
        assert.equal(state.gameOver, true);
        assert.equal(state.gameOverReason, 'injuries');
        assert.equal(Storage.hasSave(), false);
    },
    '4': () => {
        const { DATA, GameEngine } = createGame();
        const locations = { ...DATA.locations, ...DATA.locationsExtra };
        const encounters = { ...DATA.encounters, ...DATA.tradeEncounters };
        for (const region of Object.values(DATA.regions)) {
            for (const id of region.locations) assert.ok(locations[id], 'Missing location ' + id);
        }
        for (const [id, location] of Object.entries(locations)) {
            assert.ok(GameEngine.getLocation(id), 'Unreachable location ' + id);
            for (const drop of location.lootTable) assert.ok(DATA.items[drop.item], id + ': missing item ' + drop.item);
            for (const encounter of location.encounters) assert.ok(encounters[encounter], id + ': missing encounter ' + encounter);
        }
        for (const profession of Object.values(DATA.professions)) {
            for (const item of profession.startingItems) assert.ok(DATA.items[item], 'Missing starting item ' + item);
        }
        for (const encounter of Object.values(DATA.encounters)) {
            for (const choice of encounter.choices) {
                for (const item of [choice.cost, choice.rewardItem].filter(Boolean)) assert.ok(DATA.items[item], 'Missing choice item ' + item);
            }
        }
        for (const encounter of Object.values(DATA.tradeEncounters)) {
            for (const trade of encounter.trades) {
                for (const item of [trade.give, trade.receive]) assert.ok(DATA.items[item], 'Missing trade item ' + item);
            }
        }
    },
    '5': () => {
        const { DATA } = createGame();
        const locations = { ...DATA.locations, ...DATA.locationsExtra };
        for (const [trade, location] of Object.entries({
            trader_desperate: 'hospital_wing',
            trader_suspicious: 'alley',
            trader_caravan: 'farmhouse'
        })) {
            assert.ok(DATA.tradeEncounters[trade], 'Missing trade ' + trade);
            assert.ok(locations[location].encounters.includes(trade), trade + ' missing from ' + location);
        }
        for (const trade of Object.keys(DATA.tradeEncounters)) {
            assert.ok(Object.values(locations).some(location => location.encounters.includes(trade)), 'Unreachable trade ' + trade);
        }
    },
    '6': () => {
        const { DATA, GameEngine, Character } = createGame();
        const state = GameEngine.newGame();
        const c = state.character;
        c.inventory = [];
        state.shelter.upgrades.improvised_bench = true;
        Character.addItem(c, 'wood_x2');
        c.inventory[0].amount = 1;
        DATA.craftingRecipes.test = { name: 'Test', result: 'bandage', apCost: 1, ingredients: { wood_x2: 1 } };
        DATA.tradeEncounters.test = {
            trades: [{ give: 'wood_x2', giveQty: 1, receive: 'bandage', receiveQty: 1 }],
            dangerAfter: false
        };
        assert.equal(Character.getResourceCount(c, 'wood'), 1);
        assert.equal(Character.canAfford(c, { wood: 2 }), false);
        assert.equal(GameEngine.craftItem('test').success, false);
        assert.equal(GameEngine.executeTrade('test', 0).success, false);
        assert.equal(c.inventory[0].amount, 1);
        Character.addItem(c, 'wood_x2');
        assert.equal(GameEngine.craftItem('test').success, true);
        assert.equal(Character.getResourceCount(c, 'wood'), 1);
        Character.addItem(c, 'wood_x2');
        assert.equal(GameEngine.executeTrade('test', 0).success, true);
        assert.equal(Character.getResourceCount(c, 'wood'), 1);
    },
    '7': () => {
        const { DATA, GameEngine, Character } = createGame();
        const state = GameEngine.newGame();
        state.character.inventory = [];
        state.character.equipped = null;
        const choice = { id: 'test', safe: true, apCost: 2, cost: 'energy_bar', requiresResource: 'rope', requiresWeapon: true };
        DATA.encounters.test = { choices: [choice] };
        function rejected() {
            const before = JSON.stringify(state);
            const result = GameEngine.resolveEncounterChoice('pharmacy', 'test', 'test');
            assert.equal(result.success, false);
            assert.equal(JSON.stringify(state), before);
        }
        state.ap = 1;
        rejected();
        state.ap = 5;
        rejected();
        Character.addItem(state.character, 'energy_bar');
        rejected();
        Character.addItem(state.character, 'rope');
        rejected();
        choice.requiresWeapon = false;
        assert.equal(GameEngine.resolveEncounterChoice('pharmacy', 'test', 'test').success, true);
        assert.equal(state.ap, 3);
        assert.equal(Character.hasItem(state.character, 'energy_bar'), false);
        assert.equal(Character.getResourceCount(state.character, 'rope'), 1);
    },
    '8': () => {
        const { DATA, GameEngine, Math } = createGame();
        const state = GameEngine.newGame();
        const c = state.character;
        c.stats.strength = 4;
        c.stats.dexterity = 4;
        c.infection = 10;
        DATA.mutationTiers = [{ threshold: 0, effect: { scavengeBonus: 7, combatBonus: 4 } }];
        c.equipped = 'test_equipment';
        c.inventory = [
            { id: 'test_equipment', type: 'weapon', isGun: true, ammoType: 'test_supply', ammoPerShot: 2, combatBonus: 12, noAmmoBonus: 3 },
            { id: 'test_ammo', type: 'ammo', ammoType: 'test_supply', amount: 2 },
            { id: 'flashlight', scavengeBonus: 10 },
            { id: 'lockpick', scavengeBonus: 15 }
        ];
        const choice = { id: 'test', stat: 'strength', baseDifficulty: 90 };
        DATA.encounters.test = { choices: [choice] };
        const before = JSON.stringify(c.inventory);
        assert.equal(GameEngine.getChoiceOdds(choice).chance, 53);
        assert.equal(GameEngine.getChoiceOdds({ stat: 'dexterity', baseDifficulty: 90 }).chance, 62);
        assert.equal(JSON.stringify(c.inventory), before);
        Math.random = () => 0.52;
        assert.equal(GameEngine.resolveEncounterChoice('pharmacy', 'test', 'test').outcome, 'success');
        assert.ok(state.log.at(-1).text.includes('53% chance'));
        assert.equal(GameEngine.getChoiceOdds(choice).chance, 44);
        Math.random = () => 0.45;
        assert.equal(GameEngine.resolveEncounterChoice('pharmacy', 'test', 'test').outcome, 'failure');
        assert.ok(state.log.at(-1).text.includes('44% chance'));
    },
    '9': () => {
        const { GameEngine, Storage, Math } = createGame();
        const state = GameEngine.newGame();
        state.character.inventory = [];
        state.character.stats.dexterity = 3;
        state.character.infection = 50;
        const choice = { stat: 'dexterity', baseDifficulty: 95 };
        assert.equal(GameEngine.getChoiceOdds(choice).chance, 20);
        GameEngine.spendAP(12);
        assert.equal(state.timeOfDay, 'night');
        assert.equal(GameEngine.getChoiceOdds(choice).chance, 40);
        state.timeOfDay = 'day';
        Storage.saveGame(state);
        assert.equal(GameEngine.loadGame(), true);
        assert.equal(GameEngine.state.timeOfDay, 'night');
        GameEngine.state.shelter.raidRisk = 0;
        Math.random = () => 0.99;
        GameEngine.endDay();
        assert.equal(GameEngine.state.timeOfDay, 'day');
        assert.equal(GameEngine.state.ap, GameEngine.state.maxAP);
    },
    '10': () => {
        const { DATA, GameEngine, Math } = createGame();
        const state = GameEngine.newGame();
        const c = state.character;
        c.stress = 65;
        c.hunger = 0;
        c.thirst = 0;
        c.sanity = 100;
        state.shelter.windowsPatched = state.shelter.maxWindows;
        state.shelter.raidRisk = 0;
        DATA.nightEvents = [{ text: 'Test' }];
        Math.random = () => 0.99;
        GameEngine.endDay();
        assert.equal(c.stress, 75);
        assert.equal(c.sanity, 90);
        GameEngine.rest();
        assert.equal(c.stress, 65);
        DATA.encounters.test = { choices: [{ id: 'test' }] };
        c.stress = 98;
        GameEngine.resolveEncounterChoice('pharmacy', 'test', 'test');
        assert.equal(c.stress, 100);
        c.stress = 1;
        GameEngine.adjustStress(-10);
        assert.equal(c.stress, 0);
    },
    '13': () => {
        const { GameEngine, Storage, Character, DATA, localStorage } = createGame();
        const original = GameEngine.newGame();
        const saved = localStorage.getItem(Storage.SAVE_KEY);
        assert.equal(GameEngine.startShelterTest(), true);
        assert.equal(GameEngine.startShelterTest(), false);
        for (const upgrade of Object.values(DATA.shelterUpgrades)) {
            assert.equal(Character.canAfford(GameEngine.state.character, upgrade.cost), true);
        }
        assert.equal(GameEngine.patchWindow(2).success, true);
        assert.equal(GameEngine.buildUpgrade('improvised_bench').success, true);
        assert.equal(GameEngine.refillShelterTest(), true);
        assert.equal(GameEngine.state.ap, GameEngine.state.maxAP);
        Storage.deleteSave();
        assert.equal(localStorage.getItem(Storage.SAVE_KEY), saved);
        assert.equal(GameEngine.endShelterTest(), true);
        assert.equal(GameEngine.state, original);
        assert.equal(GameEngine.state.shelter.windowsPatched, 0);
        assert.equal(Storage.temporary, false);
        assert.equal(localStorage.getItem(Storage.SAVE_KEY), saved);
    },
    '12': () => {
        const { GameEngine, Character, Storage } = createGame();
        const state = GameEngine.newGame();
        Character.addItem(state.character, 'wood_x2');
        Character.addItem(state.character, 'wood_x2');
        const ap = state.ap;
        assert.equal(GameEngine.patchWindow(3).success, true);
        assert.equal(state.ap, ap - 6);
        assert.deepEqual(Array.from(GameEngine.getPatchedWindows()), [3]);
        assert.equal(GameEngine.patchWindow(3).success, false);
        assert.equal(state.ap, ap - 6);
        assert.equal(GameEngine.patchWindow().success, true);
        assert.deepEqual(Array.from(GameEngine.getPatchedWindows()), [3, 1]);
        delete state.shelter.patchedWindows;
        Storage.saveGame(state);
        assert.equal(GameEngine.loadGame(), true);
        assert.deepEqual(Array.from(GameEngine.getPatchedWindows()), [1, 2]);
    },
    '11': () => {
        const { GameEngine, Storage } = createGame();
        const state = GameEngine.newGame();
        state.log = Array.from({ length: 250 }, (_, i) => ({
            text: 'Entry ' + i, day: 1, important: i < 80
        }));
        Storage.saveGame(state);
        assert.equal(GameEngine.loadGame(), true);
        const log = GameEngine.state.log;
        assert.equal(log.length, 200);
        assert.equal(log[0].text, 'Entry 30');
        assert.equal(log[49].text, 'Entry 79');
        assert.equal(log[50].text, 'Entry 100');
        assert.equal(log.at(-1).text, 'Entry 249');
        for (let i = 0; i < 500; i++) GameEngine.addLog('Routine ' + i);
        assert.ok(GameEngine.state.log.length <= 200);
        assert.equal(GameEngine.state.log.at(-1).text, 'Routine 499');
        GameEngine.state.log = Array.from({ length: 220 }, (_, i) => ({ text: i === 0 ? 'Day 2: Built a shelter' : 'Routine ' + i }));
        GameEngine.trimLog();
        assert.equal(GameEngine.state.log[0].text, 'Day 2: Built a shelter');
    }
};

const selected = process.argv[2] ? [process.argv[2]] : Object.keys(tests);
for (const id of selected) {
    assert.ok(tests[id], 'Unknown test ' + id);
    tests[id]();
    console.log('PASS ' + id);
}
