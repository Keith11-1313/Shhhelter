// ============================================================
// PROJECT RESURGENCE: THE SILENT ZONE — UI Manager
// ============================================================

const UI = {
  currentScreen: "title",
  encounterState: null,

  init() {
    this.simplifyNavigation();
    this.bindNavigation();
    this.bindTitleScreen();
    if (Storage.hasSave()) {
      document.getElementById("btn-continue").style.display = "block";
    }
  },

  simplifyNavigation() {
    const nav = document.querySelector('.nav-list');
    const more = document.createElement('li');
    more.className = 'nav-more';
    more.innerHTML = '<details><summary>More</summary><ul></ul></details>';
    const list = more.querySelector('ul');
    for (const id of ['character', 'log']) {
      const item = nav.querySelector('[data-screen="' + id + '"]');
      if (item) list.append(item);
    }
    nav.append(more);
    for (const [id, label] of Object.entries({dashboard:'Home', scavenge:'Explore', inventory:'Bag'})) {
      nav.querySelector('[data-screen="' + id + '"] .nav-label').textContent = label;
    }
    document.addEventListener('click', event => {
      if (!more.contains(event.target)) more.querySelector('details').open = false;
    });
    more.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        more.querySelector('details').open = false;
        more.querySelector('summary').focus();
      }
    });
  },

  bindNavigation() {
    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.addEventListener("click", () => {
        const screen = btn.dataset.screen;
        if (screen && GameEngine.state && !GameEngine.state.gameOver) {
          this.showScreen(screen);
        }
      });
    });
  },

  bindTitleScreen() {
    document.getElementById("btn-new-life").addEventListener("click", () => {
      GameEngine.newGame();
      this.showCharacterReveal();
    });
    const continueBtn = document.getElementById("btn-continue");
    if (continueBtn) {
      continueBtn.addEventListener("click", () => {
        if (GameEngine.loadGame()) {
          document.getElementById("title-screen").classList.add("hidden");
          document.getElementById("game-container").classList.remove("hidden");
          this.showScreen("dashboard");
        }
      });
    }
  },

  showScreen(screenId) {
    window.scrollTo(0, 0);
    const endDay = document.getElementById("end-day-button");
    const footer = document.querySelector(".topbar .sidebar-footer");
    if (endDay && footer) footer.appendChild(endDay);
    this.currentScreen = screenId;
    const more = document.querySelector(".nav-more details");
    if (more) more.open = false;
    document.querySelectorAll(".game-screen").forEach(s => s.classList.remove("active"));
    const screen = document.getElementById(`screen-${screenId}`);
    if (screen) {
      screen.classList.add("active");
      screen.style.animation = "fadeIn 0.3s ease";
    }
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach(n => n.removeAttribute("aria-current"));
    const navItem = document.querySelector(`.nav-item[data-screen="${screenId}"]`);
    if (navItem) {
      navItem.classList.add("active");
      navItem.setAttribute("aria-current", "page");
    }
    this.updateTopBar();
    switch (screenId) {
      case "dashboard": this.renderDashboard(); break;
      case "shelter": this.renderShelter(); break;
      case "scavenge": this.renderScavenge(); break;
      case "character": this.renderCharacter(); break;
      case "log": this.renderLog(); break;
      case "inventory": this.renderInventory(); break;
    }
  },

  updateTopBar() {
    if (!GameEngine.state) return;
    const s = GameEngine.state;
    const c = s.character;
    document.getElementById("top-day").textContent = `Day ${s.day}`;
    document.getElementById("top-ap").textContent = `${s.ap}/${s.maxAP} AP`;
    this.updateBar("bar-health", c.health, c.maxHealth);
    this.updateBar("bar-hunger", c.hunger, c.maxHunger);
    this.updateBar("bar-thirst", c.thirst, c.maxThirst);
    this.updateBar("bar-sanity", c.sanity, c.maxSanity);
    this.updateBar("bar-infection", c.infection, 100);
    ["health", "hunger", "thirst", "sanity"].forEach(stat => {
      const bar = document.getElementById(`bar-${stat}`);
      const val = c[stat] !== undefined ? c[stat] : c.stats[stat];
      const max = c[`max${stat.charAt(0).toUpperCase() + stat.slice(1)}`] || 100;
      if (bar) bar.closest(".stat-bar-container").classList.toggle("critical", val / max < 0.25);
    });
    const infBar = document.getElementById("bar-infection");
    if (infBar) infBar.closest(".stat-bar-container").classList.toggle("critical", c.infection > 50);
  },

  updateBar(id, current, max) {
    const bar = document.getElementById(id);
    if (!bar) return;
    const pct = Math.max(0, Math.min(100, (current / max) * 100));
    bar.style.width = `${pct}%`;
    const label = bar.closest(".stat-bar-container").querySelector(".bar-label");
    if (label) label.textContent = `${Math.round(current)}/${max}`;
  },

  showCharacterReveal() {
    const c = GameEngine.state.character;
    document.getElementById("title-screen").classList.add("hidden");
    const reveal = document.getElementById("character-reveal");
    reveal.classList.remove("hidden");
    document.getElementById("reveal-name").textContent = c.name;
    document.getElementById("reveal-details").textContent = `${c.age} years old · ${c.sex} · ${c.profession}`;
    document.getElementById("reveal-flavor").textContent = c.professionFlavor;
    document.getElementById("reveal-str").textContent = c.stats.strength;
    document.getElementById("reveal-dex").textContent = c.stats.dexterity;
    document.getElementById("reveal-end").textContent = c.stats.endurance;
    document.getElementById("reveal-int").textContent = c.stats.intelligence;
    const itemsList = document.getElementById("reveal-items");
    itemsList.innerHTML = "";
    c.inventory.forEach(item => {
      const li = document.createElement("li");
      li.textContent = item.name;
      itemsList.appendChild(li);
    });
    document.getElementById("btn-begin").addEventListener("click", () => {
      reveal.classList.add("hidden");
      document.getElementById("game-container").classList.remove("hidden");
      this.showScreen("dashboard");
    }, { once: true });
  },

  // ── Dashboard ─────────────────────────────────────────────
  renderDashboard() {
    const s = GameEngine.state;
    const c = s.character;
    const tier = Character.getMutationTier(c);
    const recent = s.log.slice(-3).reverse();
    const dash = document.getElementById('dashboard-content');
    dash.innerHTML = `
      <section class="home-panel">
        <p class="home-kicker">Day ${s.day} · ${s.timeOfDay === 'night' ? 'Night' : 'Daylight'}</p>
        <h2>What will you do?</h2>
        <div class="home-choices">
          <button type="button" onclick="UI.showScreen('shelter')"><strong>Shelter</strong><span>Rest, build and craft</span></button>
          <button type="button" onclick="UI.showScreen('scavenge')"><strong>Explore</strong><span>Visit nearby locations</span></button>
          <button type="button" onclick="UI.showScreen('inventory')"><strong>Bag</strong><span>Use and manage supplies</span></button>
        </div>
        <p class="home-status">Windows ${s.shelter.windowsPatched}/${s.shelter.maxWindows} boarded · Raid risk ${s.shelter.raidRisk}%</p>
        ${tier ? `<div class="mutation-alert"><strong>${tier.name}</strong><p>${tier.description}</p></div>` : ''}
        <details class="home-journal"><summary>Recent activity</summary><div></div></details>
      </section>`;
    const log = dash.querySelector('.home-journal div');
    for (const entry of recent) {
      const p = document.createElement('p');
      p.textContent = entry.text;
      log.append(p);
    }
  },

  doAction(action) {
    let result;
    switch (action) {
      case "rest": result = GameEngine.rest(); break;
      case "clean": result = GameEngine.cleanDebris(); break;
      case "endDay":
        if (GameEngine.state.ap > 0) {
          this.showConfirmModal(
            'End the day early?',
            `You still have <strong>${GameEngine.state.ap}</strong> AP remaining. Unused action points will be lost. Are you sure?`,
            () => {
              GameEngine.endDay();
              if (GameEngine.state.gameOver) { this.showGameOver(); return; }
              this.showScreen("dashboard");
              this.showToast("New day. 24 AP restored.", "info");
            }
          );
          return;
        }
        GameEngine.endDay();
        if (GameEngine.state.gameOver) { this.showGameOver(); return; }
        this.showScreen("dashboard");
        this.showToast("New day. 24 AP restored.", "info");
        return;
    }
    if (result && !result.success) {
      this.showToast(result.reason, "error");
    } else if (result) {
      this.showToast(result.log || "Action complete", "success");
    }
    if (GameEngine.state.gameOver) { this.showGameOver(); return; }
    this.showScreen("dashboard");
  },

  // ── Shelter Screen ────────────────────────────────────────
  renderShelter() {
    const s = GameEngine.state;
    const c = s.character;
    const patchReason = s.shelter.windowsPatched >= s.shelter.maxWindows ? "All windows are boarded up" :
      Character.getResourceCount(c, "wood") < 2 ? "Needs 2 Wood" : s.ap < 6 ? "Needs 6 AP" : "";
    const container = document.getElementById("shelter-content");

    // Icon map for upgrades (replaces bootstrap class names)
    const upgradeIconMap = {
      'bi-tools': 'tools',
      'bi-fire': 'flame',
      'bi-cloud-rain-fill': 'cloudRain',
      'bi-shield-fill': 'shield',
      'bi-moon-fill': 'moon',
      'bi-funnel-fill': 'funnel',
      'bi-flower1': 'flower',
      'bi-binoculars-fill': 'binoculars',
    };

    let actionsHtml = `
      <div class="shelter-section">
        <h3>${icon('hammer')} Shelter Actions</h3>
        <div class="action-grid">
          <button class="action-btn" onclick="UI.shelterAction('clean')" ${s.ap < 4 ? 'disabled' : ''}>
            <span>${icon('tools')} Clear debris${s.ap < 4 ? '<small>Needs 4 AP</small>' : ''}</span> <span class="ap-cost">4 AP</span>
          </button>
          <button class="action-btn" onclick="UI.shelterAction('patch')" ${patchReason ? 'disabled' : ''}>
            <span>${icon('grid')} Board up window${patchReason ? `<small>${patchReason}</small>` : ''}</span> <span class="ap-cost">6 AP / 2 Wood</span>
          </button>
          <button class="action-btn" onclick="UI.shelterAction('rest')" ${s.ap < 8 ? 'disabled' : ''}>
            <span>${icon('moon')} Rest${s.ap < 8 ? '<small>Needs 8 AP</small>' : ''}</span> <span class="ap-cost">8 AP</span>
          </button>`;
    if (s.shelter.upgrades.alcohol_stove) {
      actionsHtml += `
          <button class="action-btn" onclick="UI.shelterAction('boil')" ${s.ap < 2 ? 'disabled' : ''}>
            <span>${icon('dropletHalf')} Boil water${s.ap < 2 ? '<small>Needs 2 AP</small>' : ''}</span> <span class="ap-cost">2 AP</span>
          </button>`;
    }
    actionsHtml += `</div></div>`;

    let upgradesHtml = `<div class="shelter-section"><h3>${icon('buildingGear')} Upgrades</h3><div class="upgrade-grid">`;
    for (const [id, upgrade] of Object.entries(DATA.shelterUpgrades)) {
      const built = s.shelter.upgrades[id];
      const locked = upgrade.requires && !s.shelter.upgrades[upgrade.requires];
      const canBuild = !built && !locked && Character.canAfford(c, upgrade.cost) && s.ap >= upgrade.apCost;
      const buildReason = locked ? `Requires ${DATA.shelterUpgrades[upgrade.requires].name}` :
        !Character.canAfford(c, upgrade.cost) ? "Needs materials" : s.ap < upgrade.apCost ? `Needs ${upgrade.apCost} AP` : "";
      const costText = Object.entries(upgrade.cost).map(([res, amt]) => {
        const have = Character.getResourceCount(c, res);
        return `<span class="${have >= amt ? 'text-success' : 'text-danger'}">${have}/${amt} ${res}</span>`;
      }).join(" / ");
      const upgradeIconName = upgradeIconMap[upgrade.icon] || 'tools';
      upgradesHtml += `
        <div class="upgrade-card ${built ? 'built' : ''} ${locked ? 'locked' : ''}">
          <div class="upgrade-icon">${icon(upgradeIconName)}</div>
          <div class="upgrade-info">
            <h4>${upgrade.name} ${built ? icon('checkCircle') : ''}</h4>
            <p>${upgrade.description}</p>
            ${!built ? `<div class="upgrade-cost">${costText} / ${upgrade.apCost} AP</div>` : ''}
            ${locked ? `<div class="upgrade-locked">${icon('lock')} Requires: ${DATA.shelterUpgrades[upgrade.requires].name}</div>` : ''}
            ${!built && !locked && buildReason ? `<small class="action-reason">${buildReason}</small>` : ''}
          </div>
          ${!built && !locked ? `<button class="build-btn" onclick="UI.buildUpgrade('${id}')" ${!canBuild ? 'disabled' : ''}>Build</button>` : ''}
        </div>`;
    }
    upgradesHtml += `</div></div>`;

    // Crafting section
    let craftingHtml = '';
    if (s.shelter.upgrades.improvised_bench) {
      craftingHtml = `<div id="shelter-crafting" class="shelter-section"><h3>${icon('tools')} Crafting Bench</h3><div class="craft-grid">`;
      for (const [id, recipe] of Object.entries(DATA.craftingRecipes)) {
        const ingredientHtml = Object.entries(recipe.ingredients).map(([itemId, qty]) => {
          const have = Character.getItemCount(c, itemId);
          const needed = Character.getItemCost(itemId, qty);
          const itemName = DATA.items[itemId]?.name || itemId;
          return `<span class="${have >= needed ? 'text-success' : 'text-danger'}">${itemName} x${qty} (${have}/${needed})</span>`;
        }).join(' + ');
        const canCraft = Character.canAffordItems(c, recipe.ingredients) && s.ap >= recipe.apCost;
        const craftReason = !Character.canAffordItems(c, recipe.ingredients) ? "Needs materials" :
          s.ap < recipe.apCost ? `Needs ${recipe.apCost} AP` : "";
        const resultItem = DATA.items[recipe.result];
        craftingHtml += `
          <div class="craft-card">
            <div class="craft-info">
              <strong>${recipe.name}</strong>
              <p>${recipe.description}</p>
              <div class="craft-ingredients">${ingredientHtml}</div>
              ${craftReason ? `<small class="action-reason">${craftReason}</small>` : ''}
              ${resultItem?.combatBonus ? `<span class="item-stat">+${resultItem.combatBonus} Combat</span>` : ''}
            </div>
            <div class="craft-action">
              <span class="ap-cost">${recipe.apCost} AP</span>
              <button class="build-btn" onclick="UI.craftItem('${id}')" ${!canCraft ? 'disabled' : ''}>Craft</button>
            </div>
          </div>`;
      }
      craftingHtml += `</div></div>`;
    } else {
      craftingHtml = `<div id="shelter-crafting" class="shelter-section"><h3>${icon('lock')} Crafting</h3><p class="empty-state">Build an Improvised Bench to unlock crafting.</p></div>`;
    }

    let statusHtml = `
      <div class="shelter-section shelter-status">
        <div class="shelter-stat">
          <span>${icon('grid')} Windows Patched</span>
          <div class="mini-bar-container"><div class="mini-bar" style="width:${(s.shelter.windowsPatched / s.shelter.maxWindows) * 100}%"></div></div>
          <span>${s.shelter.windowsPatched}/${s.shelter.maxWindows}</span>
        </div>
        <div class="shelter-stat">
          <span>${icon('warning')} Raid Risk</span>
          <div class="mini-bar-container raid"><div class="mini-bar" style="width:${s.shelter.raidRisk}%"></div></div>
          <span>${s.shelter.raidRisk}%</span>
        </div>
      </div>`;
    const expanded = new Set([...container.querySelectorAll('details.shelter-more[open]')].map(el => el.dataset.section));
    container.innerHTML = statusHtml + actionsHtml +
      `<details class="shelter-more" data-section="craft"><summary>Crafting</summary>${craftingHtml}</details>` +
      `<details class="shelter-more" data-section="build"><summary>Build upgrades</summary>${upgradesHtml}</details>`;
    container.querySelectorAll('details.shelter-more').forEach(el => { el.open = expanded.has(el.dataset.section); });
  },

  shelterAction(action, windowIndex) {
    let result;
    switch (action) {
      case "clean": result = GameEngine.cleanDebris(); break;
      case "patch": result = GameEngine.patchWindow(windowIndex); break;
      case "rest": result = GameEngine.rest(); break;
      case "boil": result = GameEngine.boilWater(); break;
    }
    if (result && !result.success) this.showToast(result.reason, "error");
    else if (result) this.showToast(result.log || "Action complete", "success");
    this.renderShelter();
    this.updateTopBar();
  },

  craftItem(recipeId) {
    const result = GameEngine.craftItem(recipeId);
    if (!result.success) this.showToast(result.reason, "error");
    else this.showToast(`Crafted ${result.item}!`, "success");
    this.renderShelter();
    this.updateTopBar();
  },

  buildUpgrade(upgradeId) {
    const result = GameEngine.buildUpgrade(upgradeId);
    if (!result.success) this.showToast(result.reason, "error");
    else this.showToast(`${DATA.shelterUpgrades[upgradeId].name} built!`, "success");
    this.renderShelter();
    this.updateTopBar();
  },

  // ── Scavenge Screen ───────────────────────────────────────
  renderScavenge() {
    const s = GameEngine.state;
    const container = document.getElementById("scavenge-content");
    if (this.encounterState) { this.renderEncounter(); return; }
    if (this.tradeState) { this.renderTradeEncounter(); return; }

    // Region selector
    let regionHtml = `<div class="region-selector"><h3>${icon('signpost')} Travel to Region</h3><div class="region-bar">`;
    for (const [id, region] of Object.entries(DATA.regions)) {
      const isCurrent = s.currentRegion === id;
      const canTravel = s.ap >= region.travelAP || isCurrent;
      regionHtml += `<button class="region-btn ${isCurrent ? 'active' : ''} ${!canTravel ? 'disabled' : ''}"
        onclick="${!isCurrent && canTravel ? `UI.travelToRegion('${id}')` : ''}"
        ${!canTravel ? 'disabled' : ''}>
        <span>${region.name}</span>
        ${!isCurrent ? `<span class="ap-cost">${region.travelAP} AP</span>` : '<span class="ap-cost">Here</span>'}
      </button>`;
    }
    regionHtml += `</div></div>`;

    // Location cards for current region
    const currentRegion = DATA.regions[s.currentRegion || 'desolated_town'];
    const locationIds = currentRegion ? currentRegion.locations : Object.keys(DATA.locations);

    let html = regionHtml + `<div class="location-grid">`;
    for (const id of locationIds) {
      const loc = GameEngine.getLocation(id);
      if (!loc) continue;
      const canTravel = s.ap >= loc.travelAP;
      let dangerPips = '';
      for (let i = 0; i < 5; i++) {
        dangerPips += `<span class="danger-pip ${i < loc.dangerLevel ? 'filled' : 'empty'}"></span>`;
      }
      html += `
        <button type="button" class="location-card ${!canTravel ? 'disabled' : ''}" ${canTravel ? `onclick="UI.scavenge('${id}')"` : 'disabled'}>
          <span class="location-danger">${dangerPips}</span>
          <span class="location-name">${loc.name}</span>
          <span class="location-desc">${loc.description}</span>
          <span class="location-meta">
            <span class="ap-cost">${icon('signpost')} ${loc.travelAP} AP</span>
            <span class="danger-label">Danger: ${loc.dangerLevel}/5</span>
          </span>
          <span class="location-flavor">${loc.flavor}</span>
          ${!canTravel ? `<small>Needs ${loc.travelAP} AP</small>` : ''}
        </button>`;
    }
    html += `</div>`;
    container.innerHTML = html;
  },

  travelToRegion(regionId) {
    const result = GameEngine.travelToRegion(regionId);
    if (!result.success) { this.showToast(result.reason, "error"); return; }
    this.showToast(`Traveled to ${result.region}`, "success");
    this.renderScavenge();
    this.updateTopBar();
  },

  scavenge(locationId) {
    const result = GameEngine.travelToLocation(locationId);
    if (!result.success) { this.showToast(result.reason, "error"); return; }

    // Check if encounter is a trading encounter
    if (result.encounterId && DATA.tradeEncounters[result.encounterId]) {
      this.tradeState = { tradeEncId: result.encounterId, ...result };
      this.renderTradeEncounter();
      this.updateTopBar();
      return;
    }

    this.encounterState = result;
    this.renderEncounter();
    this.updateTopBar();
  },

  renderTradeEncounter() {
    const container = document.getElementById("scavenge-content");
    const tradeEnc = DATA.tradeEncounters[this.tradeState.tradeEncId];
    if (!tradeEnc) { this.tradeState = null; this.renderScavenge(); return; }

    const c = GameEngine.state.character;
    let html = `<div class="encounter-panel">
      <h2>${icon('people')} ${tradeEnc.title}</h2>
      <p class="encounter-text">${tradeEnc.text}</p>
      <div class="trade-options">`;

    tradeEnc.trades.forEach((trade, idx) => {
      const haveCount = Character.getItemCount(c, trade.give);
      const needed = Character.getItemCost(trade.give, trade.giveQty);
      const canTrade = Character.canAffordItems(c, { [trade.give]: trade.giveQty });
      html += `<button class="action-btn trade-btn ${!canTrade ? 'disabled' : ''}"
        onclick="${canTrade ? `UI.executeTrade('${this.tradeState.tradeEncId}', ${idx})` : ''}"
        ${!canTrade ? 'disabled' : ''}>
        <span>${trade.label}</span>
        <span class="trade-stock ${canTrade ? 'text-success' : 'text-danger'}">(${haveCount}/${needed})</span>
      </button>`;
    });

    html += `</div>
      <button class="action-btn" onclick="UI.dismissTrade()">
        <span>${icon('arrowLeft')} Walk Away</span>
      </button>
    </div>`;
    container.innerHTML = html;
  },

  executeTrade(tradeEncId, tradeIndex) {
    const result = GameEngine.executeTrade(tradeEncId, tradeIndex);
    if (!result.success) { this.showToast(result.reason, "error"); return; }
    if (GameEngine.state.gameOver) { this.tradeState = null; this.showGameOver(); return; }
    this.showToast(`Traded ${result.gave} for ${result.received}!`, "success");
    if (result.ambush) {
      this.showToast(`Ambushed! -${result.ambushDamage} Health!`, "error");
    }
    this.tradeState = null;
    this.renderScavenge();
    this.updateTopBar();
  },

  dismissTrade() {
    this.tradeState = null;
    this.renderScavenge();
  },

  renderEncounter() {
    const container = document.getElementById("scavenge-content");
    const enc = this.encounterState;
    if (!enc) return;
    const encounter = enc.encounter;
    let html = `
      <div class="encounter-panel">
        <div class="encounter-header">
          <h2>${encounter.title}</h2>
          <span class="encounter-location">${icon('locationPin')} ${enc.location.name}</span>
        </div>
        <div class="encounter-text"><p>${encounter.text}</p></div>
        <div class="encounter-choices">`;

    for (const choice of encounter.choices) {
      let meta = "";
      if (choice.stat) {
        const chance = GameEngine.getChoiceOdds(choice).chance;
        meta = `<span class="choice-chance ${chance > 60 ? 'good' : chance > 35 ? 'mid' : 'bad'}">${chance}% (${choice.stat.toUpperCase()})</span>`;
      }
      if (choice.cost) {
        const has = Character.canAffordItems(GameEngine.state.character, { [choice.cost]: 1 });
        meta += `<span class="choice-req ${has ? '' : 'text-danger'}">Costs: ${DATA.items[choice.cost]?.name || choice.cost}</span>`;
      }
      if (choice.apCost) meta += `<span class="ap-cost">+${choice.apCost} AP</span>`;
      const requirement = GameEngine.getChoiceRequirement(choice);
      const disabled = Boolean(requirement);
      if (requirement) meta += `<span class="choice-req text-danger">${requirement}</span>`;
      html += `
        <button class="choice-btn ${choice.safe ? 'safe' : ''}" onclick="UI.resolveChoice('${choice.id}')" ${disabled ? 'disabled' : ''}>
          <span class="choice-label">${choice.label}</span>
          <div class="choice-meta">${meta}</div>
        </button>`;
    }
    html += `</div></div>`;
    container.innerHTML = html;
  },

  resolveChoice(choiceId) {
    const enc = this.encounterState;
    if (!enc) return;
    const result = GameEngine.resolveEncounterChoice(enc.locationId, enc.encounterId, choiceId);
    if (GameEngine.state.gameOver) { this.showGameOver(); return; }
    if (!result.success) { this.showToast(result.reason, "error"); this.renderEncounter(); return; }
    this.encounterState = null;

    const modal = document.getElementById("result-modal");
    const overlay = document.getElementById("modal-overlay");
    let html = `<div class="result-${result.outcome}">`;
    if (result.outcome === "success") {
      html += `<h2 class="result-title success">${icon('checkCircle')} Success!</h2>`;
      if (result.loot.length > 0) {
        html += `<div class="result-loot"><h3>Supplies found</h3><ul>`;
        result.loot.forEach(l => html += `<li>+ ${l}</li>`);
        html += `</ul></div>`;
      }
      if (result.sanity > 0) html += `<p class="text-success">+${result.sanity} Sanity</p>`;
    } else if (result.outcome === "failure") {
      html += `<h2 class="result-title failure">${icon('xCircle')} Failed!</h2>`;
      if (result.damage > 0) html += `<p class="text-danger">-${result.damage} Health</p>`;
      if (result.infection > 0) html += `<p class="text-danger">+${result.infection}% Infection</p>`;
    } else {
      html += `<h2 class="result-title neutral">${icon('arrowLeftCircle')} Retreated Safely</h2>`;
      if (result.sanity < 0) html += `<p class="text-warning">${result.sanity} Sanity</p>`;
    }
    html += `<button class="action-btn modal-close-btn" onclick="UI.closeModal()">Continue</button></div>`;
    modal.innerHTML = html;
    modal.classList.remove("hidden");
    overlay.classList.remove("hidden");
    this.openDialogFocus(modal, () => this.closeModal());
    this.updateTopBar();
  },

  closeModal() {
    this.closeDialogFocus();
    document.getElementById("result-modal").classList.add("hidden");
    document.getElementById("modal-overlay").classList.add("hidden");
    this.renderScavenge();
    this.updateTopBar();
  },

  // ── Character Screen ──────────────────────────────────────
  renderCharacter() {
    const c = GameEngine.state.character;
    const container = document.getElementById("character-content");
    const tier = Character.getMutationTier(c);
    container.innerHTML = `
      <div class="character-sheet">
        <div class="char-header">
          <h2>${c.name}</h2>
          <p>${c.age} years old · ${c.sex} · ${c.profession}</p>
          <p class="char-flavor">${c.professionFlavor}</p>
        </div>
        <div class="char-stats-grid">
          <div class="char-stat">
            <span class="stat-icon">${icon('lightning')}</span>
            <span class="stat-name">Strength</span>
            <span class="stat-value">${Character.getStatWithMutations(c, 'strength')}</span>
          </div>
          <div class="char-stat">
            <span class="stat-icon">${icon('wind')}</span>
            <span class="stat-name">Dexterity</span>
            <span class="stat-value">${Character.getStatWithMutations(c, 'dexterity')}</span>
          </div>
          <div class="char-stat">
            <span class="stat-icon">${icon('shieldCheck')}</span>
            <span class="stat-name">Endurance</span>
            <span class="stat-value">${c.stats.endurance}</span>
          </div>
          <div class="char-stat">
            <span class="stat-icon">${icon('lightbulb')}</span>
            <span class="stat-name">Intelligence</span>
            <span class="stat-value">${c.stats.intelligence}</span>
          </div>
          <div class="char-stat">
            <span class="stat-icon">${icon('eye')}</span>
            <span class="stat-name">Sanity</span>
            <span class="stat-value">${c.stats.sanity}</span>
          </div>
        </div>
        ${tier ? `
        <div class="mutation-section">
          <h3>${icon('virus')} Active Mutation: ${tier.name}</h3>
          <p>${tier.description}</p>
          <div class="infection-display">
            <div class="infection-bar-large"><div class="infection-fill" style="width:${c.infection}%"></div></div>
            <span>${c.infection}% Infected</span>
          </div>
        </div>` : `
        <div class="mutation-section clean">
          <h3>${icon('virus')} Infection: ${c.infection}%</h3>
          <p>${c.infection > 0 ? "Infection is present. Antibiotics can reduce it." : "No infection detected."}</p>
        </div>`}
        <div class="char-survival">
          <h3>${icon('chartBar')} Survival Record</h3>
          <div class="stat-row"><span>Days Survived</span><span>${GameEngine.state.day}</span></div>
          <div class="stat-row"><span>Scavenging Runs</span><span>${GameEngine.state.totalScavenges}</span></div>
          <div class="stat-row"><span>Hostiles Defeated</span><span>${GameEngine.state.totalKills}</span></div>
        </div>
      </div>`;
  },

  // ── Inventory Screen ──────────────────────────────────────
  renderInventory() {
    const c = GameEngine.state.character;
    const container = document.getElementById("inventory-content");
    const equippedWeapon = Character.getEquippedWeapon(c);

    // Equipped weapon banner
    let equippedHtml = `<div class="equipped-banner">
      <h3>${icon('crosshair')} Equipped Weapon</h3>
      ${equippedWeapon
        ? `<div class="equipped-weapon-display">
            <strong>${equippedWeapon.name}</strong>
            <span class="item-stat">+${equippedWeapon.combatBonus} Combat</span>
            <button class="unequip-btn" onclick="UI.unequipWeapon()">Unequip</button>
          </div>`
        : `<p class="equipped-empty">No weapon equipped</p>`}
    </div>`;

    const categories = {
      weapon: { label: `${icon('crosshair')} Weapons`, items: [] },
      food: { label: `${icon('flame')} Food`, items: [] },
      water: { label: `${icon('droplet')} Water`, items: [] },
      medical: { label: `${icon('bandaid')} Medical`, items: [] },
      material: { label: `${icon('box')} Materials`, items: [] },
      tool: { label: `${icon('tools')} Tools`, items: [] },
      other: { label: `${icon('paperclip')} Other`, items: [] }
    };
    c.inventory.forEach((item, idx) => {
      const cat = categories[item.type] || categories.other;
      cat.items.push({ ...item, idx });
    });
    let html = equippedHtml + `<div class="inventory-grid">`;
    for (const [type, cat] of Object.entries(categories)) {
      if (cat.items.length === 0) continue;
      html += `<div class="inv-category"><h3>${cat.label}</h3><div class="inv-items">`;
      cat.items.forEach(item => {
        const usable = ["food", "water", "medical"].includes(item.type);
        const isEquipped = item.type === 'weapon' && c.equipped === item.id;
        const isWeapon = item.type === 'weapon';
        html += `
          <div class="inv-item ${isEquipped ? 'inv-item-equipped' : ''}">
            <div class="inv-item-info">
              <strong>${item.name} ${isEquipped ? '<span class="equipped-badge">EQUIPPED</span>' : ''}</strong>
              <p>${item.description || ""}</p>
              ${item.combatBonus ? `<span class="item-stat">+${item.combatBonus} Combat</span>` : ""}
              ${item.healAmount ? `<span class="item-stat">+${item.healAmount} Health</span>` : ""}
              ${item.hungerRestore ? `<span class="item-stat">+${item.hungerRestore} Hunger</span>` : ""}
              ${item.thirstRestore ? `<span class="item-stat">+${item.thirstRestore} Thirst</span>` : ""}
              ${item.infectionCure ? `<span class="item-stat text-success">-${item.infectionCure}% Infection</span>` : ""}
              ${item.infectionRisk ? `<span class="item-stat text-warning">${icon('warning')} ${item.infectionRisk}% Infection Risk</span>` : ""}
              ${item.amount ? `<span class="item-stat">x${item.amount}</span>` : ""}
            </div>
            <div class="inv-item-actions">
              ${isWeapon && !isEquipped ? `<button class="equip-btn" onclick="UI.equipWeapon('${item.id}')">Equip</button>` : ''}
              ${isWeapon && isEquipped ? `<button class="unequip-btn" onclick="UI.unequipWeapon()">Unequip</button>` : ''}
              ${usable ? `<button class="use-btn" onclick="UI.useItem('${item.id}')">Use</button>` : ""}
            </div>
          </div>`;
      });
      html += `</div></div>`;
    }
    if (c.inventory.length === 0) html += `<p class="empty-state">Your inventory is empty. Scavenge for supplies.</p>`;
    html += `</div>`;
    container.innerHTML = html;
  },

  equipWeapon(itemId) {
    Character.equipWeapon(GameEngine.state.character, itemId);
    GameEngine.save();
    const weapon = GameEngine.state.character.inventory.find(i => i.id === itemId);
    this.showToast(`Equipped ${weapon ? weapon.name : 'weapon'}`, 'success');
    this.renderInventory();
    this.updateTopBar();
  },

  unequipWeapon() {
    Character.unequipWeapon(GameEngine.state.character);
    GameEngine.save();
    this.showToast('Weapon unequipped', 'info');
    this.renderInventory();
    this.updateTopBar();
  },

  useItem(itemId) {
    const result = GameEngine.useItem(itemId);
    if (!result.success) this.showToast(result.reason, "error");
    else this.showToast(result.effects.join(", "), "success");
    this.renderInventory();
    this.updateTopBar();
  },

  // ── Life Log ──────────────────────────────────────────────
  renderLog() {
    const s = GameEngine.state;
    const container = document.getElementById("log-content");
    let html = `<div class="life-log">`;
    const entries = [...s.log].reverse();
    let currentDay = -1;
    entries.forEach(entry => {
      if (entry.day !== currentDay) {
        if (currentDay !== -1) html += `</div>`;
        currentDay = entry.day;
        html += `<div class="log-day"><h3 class="log-day-header">Day ${currentDay}</h3>`;
      }
      html += `<p class="log-entry ${entry.text.includes("[!]") || entry.text.includes("[RAID]") ? 'warning' : ''} ${entry.text.includes("[DEATH]") ? 'death' : ''}">${entry.text}</p>`;
    });
    if (currentDay !== -1) html += `</div>`;
    html += `</div>`;
    container.innerHTML = html;
  },

  // ── Game Over ─────────────────────────────────────────────
  showGameOver() {
    const s = GameEngine.state;
    const c = s.character;
    document.getElementById("game-container").classList.add("hidden");
    const go = document.getElementById("game-over-screen");
    go.classList.remove("hidden");
    const reasons = {
      injuries: { title: "DIED OF INJURIES", iconName: "xCircle", desc: "You died from your injuries." },
      madness: { title: "SANITY LOST", iconName: "eyeOff", desc: "Your sanity gave out. You can no longer survive on your own." },
      turned: { title: "YOU HAVE TURNED", iconName: "skull", desc: "The infection ran its course. You have turned." },
      unknown: { title: "SURVIVOR LOST", iconName: "xOctagon", desc: "Your survivor did not make it." },
    };
    const reason = reasons[s.gameOverReason] || reasons.unknown;
    go.innerHTML = `
      <div class="game-over-content">
        <div class="go-icon">${icon(reason.iconName)}</div>
        <h1 class="go-title">${reason.title}</h1>
        <p class="go-desc">${reason.desc}</p>
        <div class="obituary">
          <h2>${c.name}</h2>
          <p>${c.age} years old · ${c.sex} · ${c.profession}</p>
          <hr>
          <div class="obit-stats">
            <div><span>Days Survived</span><strong>${s.day}</strong></div>
            <div><span>Scavenging Runs</span><strong>${s.totalScavenges}</strong></div>
            <div><span>Hostiles Defeated</span><strong>${s.totalKills}</strong></div>
          </div>
        </div>
        <button class="action-btn new-life-btn" onclick="location.reload()">
          ${icon('refresh')} New Life
        </button>
      </div>`;
  },

  // ── Toast ─────────────────────────────────────────────────
  showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("show"));
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  // ── Custom Confirm Modal ──────────────────────────────────
  openDialogFocus(modal, onEscape) {
    this.closeDialogFocus();
    const previous = document.activeElement;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    const focusable = () => [...modal.querySelectorAll("button:not(:disabled), a[href], input:not(:disabled), [tabindex='0']")];
    const handleKey = event => {
      if (event.key === "Escape") { event.preventDefault(); onEscape(); return; }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) { event.preventDefault(); return; }
      if (event.shiftKey && document.activeElement === items[0]) {
        event.preventDefault(); items[items.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === items[items.length - 1]) {
        event.preventDefault(); items[0].focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    this.dialogFocus = { previous, handleKey };
    focusable()[0]?.focus();
  },

  closeDialogFocus() {
    if (!this.dialogFocus) return;
    const { previous, handleKey } = this.dialogFocus;
    document.removeEventListener("keydown", handleKey);
    this.dialogFocus = null;
    if (previous?.isConnected) previous.focus();
  },

  showConfirmModal(title, message, onConfirm) {
    const overlay = document.getElementById("confirm-modal-overlay");
    const modal = document.getElementById("confirm-modal");
    document.getElementById("confirm-modal-title").textContent = title;
    document.getElementById("confirm-modal-message").innerHTML = message;
    overlay.classList.remove("hidden");
    modal.classList.remove("hidden");
    requestAnimationFrame(() => {
      overlay.classList.add("visible");
      modal.classList.add("visible");
    });

    const cancelBtn = document.getElementById("confirm-modal-cancel");
    const okBtn = document.getElementById("confirm-modal-ok");
    this.openDialogFocus(modal, () => cancelBtn.click());

    const cleanup = () => {
      cancelBtn.replaceWith(cancelBtn.cloneNode(true));
      okBtn.replaceWith(okBtn.cloneNode(true));
    };

    cancelBtn.addEventListener("click", () => {
      this.hideConfirmModal();
      cleanup();
    }, { once: true });

    okBtn.addEventListener("click", () => {
      this.hideConfirmModal();
      cleanup();
      if (onConfirm) onConfirm();
    }, { once: true });

    overlay.addEventListener("click", () => {
      this.hideConfirmModal();
      cleanup();
    }, { once: true });
  },

  hideConfirmModal() {
    this.closeDialogFocus();
    const overlay = document.getElementById("confirm-modal-overlay");
    const modal = document.getElementById("confirm-modal");
    overlay.classList.remove("visible");
    modal.classList.remove("visible");
    setTimeout(() => {
      overlay.classList.add("hidden");
      modal.classList.add("hidden");
    }, 300);
  }
};

document.addEventListener("DOMContentLoaded", () => { UI.init(); });
