// ============================================================
// PROJECT RESURGENCE: THE SILENT ZONE — Game Data
// ============================================================

const DATA = {

  // ── Name Pools ──────────────────────────────────────────────
  firstNamesMale: [
    "Marco", "Jerico", "Rafael", "Andrei", "Miguel", "Carlo", "Darius",
    "Elijah", "Gabriel", "Jonas", "Kevin", "Lance", "Nathaniel", "Paolo",
    "Renzo", "Samuel", "Tristan", "Victor", "Xander", "Zach"
  ],
  firstNamesFemale: [
    "Althea", "Bianca", "Camille", "Daniela", "Elena", "Franchesca",
    "Gabrielle", "Hannah", "Isabelle", "Jasmine", "Katrina", "Lara",
    "Mia", "Nicole", "Patricia", "Regina", "Samantha", "Thea", "Vanessa", "Ysabel"
  ],
  lastNames: [
    "Santos", "Reyes", "Cruz", "Bautista", "Del Rosario", "Gonzales",
    "Ramos", "Aquino", "Garcia", "Mendoza", "Torres", "Rivera",
    "Villanueva", "Tan", "Lim", "Ocampo", "Navarro", "Castillo",
    "Aguilar", "Fernandez"
  ],

  // ── Professions ─────────────────────────────────────────────
  professions: {
    unemployed: {
      name: "Unemployed",
      description: "No job training or stat bonuses.",
      statMods: {},
      startingItems: ["energy_bar", "water_bottle", "phone_dead"],
      flavor: "You were between jobs when the sirens began. There was no shift to report for."
    },
    fire_officer: {
      name: "Fire Officer",
      description: "Fire service training adds Strength and Endurance.",
      statMods: { strength: 2, endurance: 3 },
      startingItems: ["fire_axe", "bandage", "water_bottle"],
      flavor: "Eight years with the fire department. You still wake up at every siren."
    },
    police: {
      name: "Police Officer",
      description: "Police training adds Strength, Dexterity and Endurance.",
      statMods: { strength: 1, dexterity: 2, endurance: 1 },
      startingItems: ["pistol", "ammo_9mm", "baton", "flashlight"],
      flavor: "You left your badge at the station. There was nobody to hand it to."
    },
    nurse: {
      name: "Nurse",
      description: "Medical training adds Intelligence, Endurance and Dexterity. Start with medical supplies.",
      statMods: { intelligence: 3, endurance: 1, dexterity: 1 },
      startingItems: ["medkit", "bandage", "bandage", "water_bottle"],
      flavor: "The last ward you worked in ran out of clean sheets before it ran out of patients."
    },
    construction: {
      name: "Construction Worker",
      description: "Construction work adds Strength and Endurance.",
      statMods: { strength: 3, endurance: 2 },
      startingItems: ["crowbar", "scrap_x3", "wood_x2", "nails"],
      flavor: "You recognize the buildings you helped put up. Most still have their foundations."
    },
    mechanic: {
      name: "Mechanic",
      description: "Mechanical work adds Strength, Dexterity and Intelligence.",
      statMods: { strength: 2, dexterity: 2, intelligence: 1 },
      startingItems: ["wrench", "scrap_x3", "scrap_x3", "duct_tape"],
      flavor: "You used to know a bad engine by its idle. The streets have been quiet for weeks."
    },
    cook: {
      name: "Chef",
      description: "Kitchen work adds Intelligence, Endurance and Sanity.",
      statMods: { intelligence: 1, endurance: 2, sanity: 1 },
      startingItems: ["kitchen_knife", "canned_food", "canned_food", "spices", "rice"],
      flavor: "The last meal you cooked was sinigang. You still remember the smell."
    },
    farmer: {
      name: "Farmer",
      description: "Farm work adds Strength, Endurance and Sanity.",
      statMods: { strength: 1, endurance: 3, sanity: 1 },
      startingItems: ["hatchet", "canned_food", "rope", "water_bottle"],
      flavor: "You kept a planting calendar in your kitchen. The seasons still matter."
    },
    security: {
      name: "Security Guard",
      description: "Security work adds Strength, Dexterity and Endurance.",
      statMods: { strength: 2, dexterity: 1, endurance: 2 },
      startingItems: ["baton", "flashlight", "bandage"],
      flavor: "You knew every light in the empty office block. Night shifts rarely surprised you."
    },
    electrician: {
      name: "Electrician",
      description: "Electrical work adds Intelligence and Dexterity.",
      statMods: { intelligence: 3, dexterity: 2 },
      startingItems: ["wrench", "duct_tape", "scrap_x3", "flashlight"],
      flavor: "You fixed wiring for a living. Most of it is dead now."
    },
    burglar: {
      name: "Burglar",
      description: "A quick touch adds Dexterity and Intelligence.",
      statMods: { dexterity: 3, intelligence: 1 },
      startingItems: ["lockpick", "flashlight", "backpack", "broken_bottle"],
      flavor: "You knew which shop doors stuck in the rain. You still listen before opening one."
    },
    veteran: {
      name: "Veteran",
      description: "Service training adds Strength, Dexterity and Endurance.",
      statMods: { strength: 2, dexterity: 2, endurance: 2 },
      startingItems: ["machete", "bandage", "water_bottle", "energy_bar"],
      flavor: "You kept a spare pair of boots by the door. You still check the soles every morning."
    },
    student: {
      name: "Student",
      description: "Student life adds Dexterity, Intelligence and Sanity.",
      statMods: { dexterity: 2, intelligence: 1, sanity: 1 },
      startingItems: ["backpack", "energy_bar", "phone_dead"],
      flavor: "Finals were coming up. Your unfinished notes are still in your bag."
    },
    teacher: {
      name: "Teacher",
      description: "Teaching adds Intelligence and Sanity.",
      statMods: { intelligence: 3, sanity: 2 },
      startingItems: ["notebook", "water_bottle", "canned_food"],
      flavor: "You kept a spare notebook for students who forgot theirs. You still carry it."
    },
    park_ranger: {
      name: "Park Ranger",
      description: "Trail work adds Strength, Dexterity, Endurance and Intelligence.",
      statMods: { strength: 1, dexterity: 1, endurance: 2, intelligence: 1 },
      startingItems: ["hatchet", "rope", "flashlight", "water_bottle"],
      flavor: "You patrolled the trails alone for years. You know how to read the ground."
    }
  },

  // ── Items ───────────────────────────────────────────────────
  items: {
    // Weapons
    crowbar: { name: "Crowbar", type: "weapon", combatBonus: 15, description: "A heavy steel bar with a flattened end." },
    wrench: { name: "Wrench", type: "weapon", combatBonus: 10, description: "A worn steel wrench." },
    kitchen_knife: { name: "Kitchen Knife", type: "weapon", combatBonus: 12, description: "A kitchen knife with a short blade." },
    baton: { name: "Baton", type: "weapon", combatBonus: 13, description: "A scuffed standard-issue baton." },
    machete: { name: "Machete", type: "weapon", combatBonus: 20, description: "A broad blade with a worn grip." },
    pipe: { name: "Lead Pipe", type: "weapon", combatBonus: 8, description: "A length of heavy lead pipe." },
    bat: { name: "Baseball Bat", type: "weapon", combatBonus: 14, description: "The aluminum is dented along the barrel." },
    fire_axe: { name: "Fire Axe", type: "weapon", combatBonus: 22, description: "The red paint has chipped around the head." },
    improvised_spear: { name: "Improvised Spear", type: "weapon", combatBonus: 16, description: "An improvised spear with a cloth grip." },
    broken_bottle: { name: "Broken Bottle", type: "weapon", combatBonus: 6, description: "A bottle with a jagged edge." },
    katana: { name: "Katana", type: "weapon", combatBonus: 25, description: "A collector's display sword." },
    golf_club: { name: "Golf Club", type: "weapon", combatBonus: 11, description: "A worn 9-iron." },
    hatchet: { name: "Hatchet", type: "weapon", combatBonus: 18, description: "A small axe with a wooden handle." },

    // Guns (require ammo)
    pistol: { name: "Pistol", type: "weapon", combatBonus: 30, ammoType: "ammo_9mm", ammoPerShot: 1, noAmmoBonus: 3, description: "A 9mm pistol. Ammunition is scarce.", isGun: true },
    revolver: { name: "Revolver", type: "weapon", combatBonus: 28, ammoType: "ammo_38", ammoPerShot: 1, noAmmoBonus: 3, description: "A .38 Special revolver with a six-round capacity.", isGun: true },
    shotgun: { name: "Shotgun", type: "weapon", combatBonus: 40, ammoType: "ammo_shells", ammoPerShot: 1, noAmmoBonus: 5, description: "A pump-action shotgun.", isGun: true },
    hunting_rifle: { name: "Hunting Rifle", type: "weapon", combatBonus: 35, ammoType: "ammo_rifle", ammoPerShot: 1, noAmmoBonus: 4, description: "A bolt-action hunting rifle.", isGun: true },

    // Ammo
    ammo_9mm: { name: "9mm Rounds (x6)", type: "ammo", ammoType: "ammo_9mm", amount: 6, description: "Six rounds of 9mm ammunition." },
    ammo_38: { name: ".38 Rounds (x6)", type: "ammo", ammoType: "ammo_38", amount: 6, description: "Six .38 rounds." },
    ammo_shells: { name: "Shotgun Shells (x4)", type: "ammo", ammoType: "ammo_shells", amount: 4, description: "Four 12-gauge shells." },
    ammo_rifle: { name: "Rifle Rounds (x5)", type: "ammo", ammoType: "ammo_rifle", amount: 5, description: "Five rifle rounds." },

    // Crafted weapons (lower damage than scavenged)
    crafted_spear: { name: "Improvised Spear", type: "weapon", combatBonus: 12, description: "An improvised spear." },
    crafted_club: { name: "Nail Club", type: "weapon", combatBonus: 10, description: "A wooden club fitted with nails." },
    crafted_shiv: { name: "Glass Shiv", type: "weapon", combatBonus: 7, description: "A glass shiv with a cloth grip." },
    crafted_axe: { name: "Makeshift Axe", type: "weapon", combatBonus: 15, description: "A makeshift axe with a scrap metal head." },

    // Medical
    medkit: { name: "Medkit", type: "medical", healAmount: 35, description: "A medical kit with supplies for serious injuries." },
    bandage: { name: "Bandage", type: "medical", healAmount: 15, description: "A clean dressing for an injury." },
    antibiotics: { name: "Antibiotics", type: "medical", infectionCure: 20, description: "Medication that reduces Infection." },
    antiviral: { name: "Antiviral", type: "medical", infectionCure: 40, description: "Experimental medication that reduces Infection." },
    painkillers: { name: "Painkillers", type: "medical", healAmount: 10, sanityRestore: 5, description: "Pain relief that also restores some Sanity." },
    herbs: { name: "Medicinal Herbs", type: "medical", healAmount: 8, description: "Bitter herbs with a small healing effect." },

    // Food
    canned_food: { name: "Canned Food", type: "food", hungerRestore: 30, description: "A tin of corned beef past its expiry date." },
    energy_bar: { name: "Energy Bar", type: "food", hungerRestore: 15, description: "A stale but edible energy bar." },
    rice: { name: "Rice (1 Cup)", type: "food", hungerRestore: 25, requiresCooking: true, description: "A cup of rice. It needs cooking." },
    dried_fish: { name: "Dried Fish", type: "food", hungerRestore: 20, description: "Salted fish that keeps for a long time." },
    rat_meat: { name: "Rat Meat", type: "food", hungerRestore: 20, requiresCooking: true, infectionRisk: 5, description: "Raw meat. Cook it before eating." },
    spices: { name: "Spices", type: "food", hungerRestore: 0, cookingBonus: true, description: "Seasoning that improves cooked food." },

    // Water
    water_bottle: { name: "Clean Water", type: "water", thirstRestore: 40, description: "Clear drinking water." },
    dirty_water: { name: "Dirty Water", type: "water", thirstRestore: 30, infectionRisk: 8, description: "Cloudy water. Drinking it can raise Infection." },

    // Crafting Materials
    scrap_x3: { name: "Scrap Metal (x3)", type: "material", resource: "scrap", amount: 3, description: "Bent metal suitable for crafting." },
    wood_x2: { name: "Wood (x2)", type: "material", resource: "wood", amount: 2, description: "Two sturdy boards with splintered edges." },
    duct_tape: { name: "Duct Tape", type: "material", resource: "tape", amount: 1, description: "A roll of adhesive tape." },
    cloth: { name: "Cloth Scraps", type: "material", resource: "cloth", amount: 2, description: "Two pieces of torn fabric." },
    nails: { name: "Box of Nails", type: "material", resource: "nails", amount: 1, description: "A box of rusty but usable nails." },
    rope: { name: "Rope (3m)", type: "material", resource: "rope", amount: 1, description: "Three meters of frayed rope." },

    // Tools / Misc
    flashlight: { name: "Flashlight", type: "tool", scavengeBonus: 10, description: "A flashlight with a dim beam." },
    notebook: { name: "Notebook", type: "tool", description: "A notebook filled with old notes and maps." },
    backpack: { name: "Backpack", type: "tool", carryBonus: 5, description: "A backpack with room for extra supplies." },
    phone_dead: { name: "Dead Phone", type: "junk", description: "The phone has no power. Its gallery held your photos." },
    lockpick: { name: "Lockpick Set", type: "tool", scavengeBonus: 15, description: "A small set that helps when searching locations." },
    candle: { name: "Candle", type: "tool", description: "A candle that burns for a few hours." },
  },

  // ── Shelter Upgrades ────────────────────────────────────────
  shelterUpgrades: {
    improvised_bench: {
      name: "Improvised Bench",
      description: "Unlocks basic crafting at the shelter.",
      cost: { scrap: 5 },
      apCost: 6,
      effect: "unlockCrafting",
      icon: "bi-tools"
    },
    alcohol_stove: {
      name: "Alcohol Stove",
      description: "Lets you cook food and boil dirty water.",
      cost: { scrap: 3, wood: 2 },
      apCost: 5,
      requires: "improvised_bench",
      effect: "enableCooking",
      icon: "bi-fire"
    },
    rain_collector: {
      name: "Rain Collector",
      description: "Collects dirty water each day.",
      cost: { wood: 4, scrap: 2 },
      apCost: 6,
      effect: "dailyWater",
      icon: "bi-cloud-rain-fill"
    },
    barricade: {
      name: "Barricade",
      description: "Reinforces entry points and reduces raid risk.",
      cost: { wood: 6, scrap: 4, nails: 1 },
      apCost: 8,
      effect: "reduceRaid",
      raidReduction: 30,
      icon: "bi-shield-fill"
    },
    bed_roll: {
      name: "Bed Roll",
      description: "Rest restores 50% more Health and Sanity.",
      cost: { cloth: 4, wood: 2 },
      apCost: 4,
      effect: "betterRest",
      icon: "bi-moon-fill"
    },
    water_filter: {
      name: "Water Filter",
      description: "Turns dirty water into clean water.",
      cost: { scrap: 4, cloth: 2, tape: 1 },
      apCost: 6,
      requires: "rain_collector",
      effect: "purifyWater",
      icon: "bi-funnel-fill"
    },
    herb_garden: {
      name: "Herb Garden",
      description: "Produces medicinal herbs over time.",
      cost: { wood: 3, rope: 1 },
      apCost: 5,
      effect: "dailyHerbs",
      icon: "bi-flower1"
    },
    lookout_post: {
      name: "Lookout Post",
      description: "Helps you spot threats before they reach the shelter.",
      cost: { wood: 5, scrap: 3, rope: 1 },
      apCost: 7,
      requires: "barricade",
      effect: "earlyWarning",
      raidReduction: 20,
      icon: "bi-binoculars-fill"
    }
  },

  // ── Shelter Actions ─────────────────────────────────────────
  shelterActions: {
    clean_debris: {
      name: "Clean Debris",
      description: "Clear rubble for useful materials.",
      apCost: 4,
      loot: [
        { item: "scrap_x3", chance: 40 },
        { item: "wood_x2", chance: 35 },
        { item: "cloth", chance: 20 },
        { item: "nails", chance: 10 },
        { item: "rope", chance: 8 },
      ]
    },
    patch_window: {
      name: "Patch Windows",
      description: "Board up a broken window to reduce sickness and raid risk.",
      apCost: 6,
      requiresResource: { wood: 2 },
      effect: "reduceExposure",
      maxUses: 3,
      icon: "bi-grid-fill"
    },
    rest: {
      name: "Rest",
      description: "Recover Health and Sanity.",
      apCost: 8,
      healthRestore: 10,
      sanityRestore: 8,
      icon: "bi-moon-fill"
    },
    boil_water: {
      name: "Boil Water",
      description: "Turn dirty water into clean water. Requires an Alcohol Stove.",
      apCost: 2,
      requires: "alcohol_stove",
      effect: "purifyWater",
      icon: "bi-droplet-half"
    },
    cook_food: {
      name: "Cook Food",
      description: "Cook raw food. Requires an Alcohol Stove.",
      apCost: 3,
      requires: "alcohol_stove",
      effect: "cookFood",
      icon: "bi-cup-hot-fill"
    }
  },

  // ── Locations ───────────────────────────────────────────────
  locations: {
    convenience_store: {
      name: "Abandoned Convenience Store",
      description: "The shutters hang halfway open. Food may remain behind the counter.",
      dangerLevel: 2,
      travelAP: 2,
      lootTable: [
        { item: "canned_food", chance: 30 },
        { item: "energy_bar", chance: 25 },
        { item: "water_bottle", chance: 20 },
        { item: "dirty_water", chance: 15 },
        { item: "cloth", chance: 15 },
        { item: "duct_tape", chance: 10 },
      ],
      encounters: ["quiet_search", "rat_nest", "looter_standoff", "survivor_wounded"],
      flavor: "A strip of price labels hangs from the empty refrigerator."
    },
    hospital_wing: {
      name: "Hospital Wing",
      description: "The ward is standing. The supply rooms are farther inside.",
      dangerLevel: 3,
      travelAP: 3,
      lootTable: [
        { item: "bandage", chance: 30 },
        { item: "painkillers", chance: 25 },
        { item: "antibiotics", chance: 15 },
        { item: "medkit", chance: 10 },
        { item: "cloth", chance: 20 },
        { item: "water_bottle", chance: 10 },
      ],
      encounters: ["shambler_guard", "locked_cabinet", "collapse_risk", "quiet_search", "trader_desperate"],
      flavor: "Curtains hang across the ward. A trolley blocks the stairwell."
    },
    pharmacy: {
      name: "Abandoned Pharmacy",
      description: "Most shelves are empty. The back room is still unchecked.",
      dangerLevel: 2,
      travelAP: 3,
      lootTable: [
        { item: "bandage", chance: 35 },
        { item: "painkillers", chance: 25 },
        { item: "antibiotics", chance: 10 },
        { item: "antiviral", chance: 3 },
        { item: "herbs", chance: 20 },
        { item: "dirty_water", chance: 15 },
      ],
      encounters: ["shambler_guard", "locked_cabinet", "survivor_wounded", "quiet_search"],
      flavor: "The lights are out. Glass crunches underfoot."
    },
    school: {
      name: "Silent School",
      description: "Desks sit in rows. The cafeteria may still hold food.",
      dangerLevel: 3,
      travelAP: 3,
      lootTable: [
        { item: "canned_food", chance: 25 },
        { item: "water_bottle", chance: 15 },
        { item: "notebook", chance: 20 },
        { item: "cloth", chance: 30 },
        { item: "rope", chance: 10 },
        { item: "bat", chance: 8 },
      ],
      encounters: ["pack_shamblers", "trapped_survivor", "collapse_risk", "quiet_search"],
      flavor: "Children's drawings still cover the walls."
    },
    sarisari: {
      name: "Looted Sari-Sari Store",
      description: "The neighborhood store has been picked over. A few corners remain unchecked.",
      dangerLevel: 1,
      travelAP: 2,
      lootTable: [
        { item: "canned_food", chance: 30 },
        { item: "energy_bar", chance: 25 },
        { item: "rice", chance: 20 },
        { item: "dirty_water", chance: 25 },
        { item: "duct_tape", chance: 10 },
        { item: "spices", chance: 15 },
      ],
      encounters: ["looter_standoff", "quiet_search", "quiet_search", "rat_nest"],
      flavor: "Faded signs advertise phone load and candy."
    },
    hospital: {
      name: "Collapsed Hospital",
      description: "Half the building has collapsed. Medical supplies may remain inside.",
      dangerLevel: 5,
      travelAP: 4,
      lootTable: [
        { item: "medkit", chance: 20 },
        { item: "antibiotics", chance: 18 },
        { item: "antiviral", chance: 8 },
        { item: "bandage", chance: 30 },
        { item: "painkillers", chance: 25 },
        { item: "scrap_x3", chance: 15 },
      ],
      encounters: ["shambler_horde", "shambler_guard", "collapse_risk", "locked_cabinet"],
      flavor: "The smell of antiseptic hangs over the ward. A machine beeps in an empty room."
    },
    alley: {
      name: "Dark Alley Network",
      description: "Back streets wind between buildings. Someone may be waiting around the next corner.",
      dangerLevel: 3,
      travelAP: 2,
      lootTable: [
        { item: "pipe", chance: 20 },
        { item: "scrap_x3", chance: 30 },
        { item: "cloth", chance: 25 },
        { item: "rat_meat", chance: 20 },
        { item: "lockpick", chance: 5 },
        { item: "nails", chance: 15 },
      ],
      encounters: ["shambler_guard", "looter_standoff", "rat_nest", "quiet_search", "trader_suspicious"],
      flavor: "Grime covers the graffiti. Something moves in the dark."
    },
    market: {
      name: "Flooded Market",
      description: "Water reaches your knees. Loose supplies float between submerged stalls.",
      dangerLevel: 4,
      travelAP: 3,
      lootTable: [
        { item: "canned_food", chance: 25 },
        { item: "dried_fish", chance: 20 },
        { item: "wood_x2", chance: 30 },
        { item: "rope", chance: 20 },
        { item: "machete", chance: 5 },
        { item: "dirty_water", chance: 35 },
      ],
      encounters: ["pack_shamblers", "survivor_wounded", "flood_hazard", "quiet_search"],
      flavor: "Water laps against the rusted stalls. The air smells of rotting fish."
    },
    church: {
      name: "Abandoned Church",
      description: "The stained glass is shattered and the pews are overturned.",
      dangerLevel: 3,
      travelAP: 3,
      lootTable: [
        { item: "bandage", chance: 25 },
        { item: "water_bottle", chance: 15 },
        { item: "cloth", chance: 35 },
        { item: "canned_food", chance: 20 },
        { item: "candle", chance: 30 },
        { item: "rope", chance: 15 },
      ],
      encounters: ["shambler_guard", "survivor_wounded", "quiet_search", "feral_dogs"],
      flavor: "Candle wax has pooled on the floor. Some of it is still warm."
    },
    police_station: {
      name: "Overrun Police Station",
      description: "The barricades are down and the cells stand open. The armory may still hold supplies.",
      dangerLevel: 5,
      travelAP: 4,
      lootTable: [
        { item: "baton", chance: 20 },
        { item: "fire_axe", chance: 8 },
        { item: "medkit", chance: 12 },
        { item: "bandage", chance: 25 },
        { item: "flashlight", chance: 15 },
        { item: "scrap_x3", chance: 20 },
        { item: "lockpick", chance: 10 },
      ],
      encounters: ["armored_shambler", "pack_shamblers", "locked_cabinet", "survivor_hostile"],
      flavor: "Blood stains the duty desk. The radio hisses with static."
    },
    parking_garage: {
      name: "Underground Parking",
      description: "The passage runs three levels down. Sounds carry through the cold air.",
      dangerLevel: 4,
      travelAP: 3,
      lootTable: [
        { item: "scrap_x3", chance: 35 },
        { item: "duct_tape", chance: 20 },
        { item: "wrench", chance: 15 },
        { item: "golf_club", chance: 8 },
        { item: "nails", chance: 20 },
        { item: "dirty_water", chance: 15 },
        { item: "hatchet", chance: 5 },
      ],
      encounters: ["shambler_guard", "gas_leak", "rat_nest", "collapse_risk"],
      flavor: "Oil stains cover the floor. Something moves between the pillars."
    },
    residential: {
      name: "Residential Ruins",
      description: "A row of collapsed townhouses. Kitchens and bedrooms lie open to the sky.",
      dangerLevel: 2,
      travelAP: 2,
      lootTable: [
        { item: "canned_food", chance: 25 },
        { item: "kitchen_knife", chance: 10 },
        { item: "cloth", chance: 30 },
        { item: "wood_x2", chance: 25 },
        { item: "water_bottle", chance: 10 },
        { item: "energy_bar", chance: 20 },
        { item: "broken_bottle", chance: 15 },
      ],
      encounters: ["quiet_search", "rat_nest", "feral_dogs", "trapped_survivor"],
      flavor: "Family photos lie in broken frames beside a child's shoe."
    }
  },

  // ── Encounters ──────────────────────────────────────────────
  encounters: {
    shambler_guard: {
      title: "The Shambler",
      text: "A shambler stands between you and a supply crate. It has not noticed you.",
      enemyDanger: 15,
      choices: [
        { id: "sneak", label: "Sneak past", stat: "dexterity", baseDifficulty: 30, successLoot: true, failDamage: 15, failInfection: 15 },
        { id: "fight", label: "Fight", stat: "strength", baseDifficulty: 25, successLoot: true, failDamage: 25, failInfection: 20, requiresWeapon: true },
        { id: "retreat", label: "Back away", stat: null, baseDifficulty: 0, successLoot: false, safe: true }
      ]
    },
    pack_shamblers: {
      title: "The Pack",
      text: "Three shamblers crowd around a body. A full bag lies beside it.",
      enemyDanger: 35,
      choices: [
        { id: "sneak", label: "Crawl past", stat: "dexterity", baseDifficulty: 50, successLoot: true, failDamage: 30, failInfection: 25 },
        { id: "distract", label: "Distract them", stat: "intelligence", baseDifficulty: 35, successLoot: true, failDamage: 15, failInfection: 10 },
        { id: "retreat", label: "Leave", stat: null, baseDifficulty: 0, successLoot: false, safe: true }
      ]
    },
    shambler_horde: {
      title: "The Horde",
      text: "Dozens of shamblers shuffle through the corridor. The medical supply room lies beyond them.",
      enemyDanger: 60,
      choices: [
        { id: "sneak", label: "Find another route", stat: "dexterity", baseDifficulty: 60, successLoot: true, failDamage: 40, failInfection: 30 },
        { id: "distract", label: "Make a distraction", stat: "intelligence", baseDifficulty: 45, successLoot: true, failDamage: 20, failInfection: 15 },
        { id: "retreat", label: "Turn back", stat: null, baseDifficulty: 0, successLoot: false, safe: true }
      ]
    },
    locked_cabinet: {
      title: "Locked Cabinet",
      text: "The medicine cabinet is intact. Its lock is still in place.",
      enemyDanger: 0,
      choices: [
        { id: "pick", label: "Pick the lock", stat: "dexterity", baseDifficulty: 35, successLoot: true, bonusLoot: true },
        { id: "force", label: "Force it open", stat: "strength", baseDifficulty: 30, successLoot: true, noiseAlert: true },
        { id: "leave", label: "Leave it", stat: null, baseDifficulty: 0, successLoot: false, safe: true }
      ]
    },
    survivor_wounded: {
      title: "Wounded Survivor",
      text: "A woman sits against the wall, bleeding from her leg. She asks for help and mentions her daughter.",
      enemyDanger: 0,
      choices: [
        { id: "help", label: "Help her (1 Bandage)", stat: "intelligence", baseDifficulty: 15, cost: "bandage", sanityGain: 10, rewardItem: "canned_food" },
        { id: "trade", label: "Trade supplies", stat: null, baseDifficulty: 0, trade: true },
        { id: "leave", label: "Walk away", stat: null, baseDifficulty: 0, sanityLoss: 8 }
      ]
    },
    trapped_survivor: {
      title: "Trapped Behind Rubble",
      text: "A voice calls from behind the collapsed wall. The rubble may be possible to move.",
      enemyDanger: 0,
      choices: [
        { id: "dig", label: "Clear the rubble", stat: "strength", baseDifficulty: 30, sanityGain: 12, rewardItem: "lockpick", apCost: 3 },
        { id: "call", label: "Call out", stat: "intelligence", baseDifficulty: 20, noiseAlert: true, sanityGain: 5 },
        { id: "leave", label: "Leave", stat: null, baseDifficulty: 0, sanityLoss: 10 }
      ]
    },
    looter_standoff: {
      title: "The Looter",
      text: "A man carrying a pipe spots you. He holds a bag of supplies and stays where he is.",
      enemyDanger: 20,
      choices: [
        { id: "talk", label: "\"Easy. I'm not looking for trouble.\"", stat: "intelligence", baseDifficulty: 30, successLoot: false, peacefulResolve: true },
        { id: "fight", label: "Rush him", stat: "strength", baseDifficulty: 35, successLoot: true, failDamage: 20, requiresWeapon: false },
        { id: "retreat", label: "Back away", stat: null, baseDifficulty: 0, successLoot: false, safe: true }
      ]
    },
    rat_nest: {
      title: "Rat Colony",
      text: "Oversized rats guard a nest near the crates. The crates may hold supplies.",
      enemyDanger: 10,
      choices: [
        { id: "clear", label: "Clear the area", stat: "strength", baseDifficulty: 20, successLoot: true, failDamage: 10, failInfection: 5 },
        { id: "sneak", label: "Reach around", stat: "dexterity", baseDifficulty: 25, successLoot: true, failDamage: 8 },
        { id: "retreat", label: "Leave", stat: null, baseDifficulty: 0, successLoot: false, safe: true }
      ]
    },
    collapse_risk: {
      title: "Unstable Structure",
      text: "The ceiling creaks. Cracks run across the concrete above scattered supplies.",
      enemyDanger: 0,
      choices: [
        { id: "dash", label: "Sprint through", stat: "dexterity", baseDifficulty: 40, successLoot: true, failDamage: 35 },
        { id: "careful", label: "Move carefully", stat: "intelligence", baseDifficulty: 30, successLoot: true, apCost: 2, failDamage: 20 },
        { id: "retreat", label: "Turn back", stat: null, baseDifficulty: 0, successLoot: false, safe: true }
      ]
    },
    flood_hazard: {
      title: "Rising Waters",
      text: "The water is rising. A crate floats just beyond reach in the strong current.",
      enemyDanger: 0,
      choices: [
        { id: "swim", label: "Swim for the crate", stat: "endurance", baseDifficulty: 35, successLoot: true, failDamage: 15, failInfection: 10 },
        { id: "fashion", label: "Make a hook", stat: "intelligence", baseDifficulty: 25, successLoot: true, requiresResource: "rope" },
        { id: "retreat", label: "Leave the crate", stat: null, baseDifficulty: 0, successLoot: false, safe: true }
      ]
    },
    quiet_search: {
      title: "Quiet Moment",
      text: "The area is quiet. There is time to search the corners.",
      enemyDanger: 0,
      choices: [
        { id: "thorough", label: "Search carefully", stat: "intelligence", baseDifficulty: 15, successLoot: true, bonusLoot: true },
        { id: "quick", label: "Grab supplies", stat: "dexterity", baseDifficulty: 10, successLoot: true },
        { id: "rest", label: "Rest", stat: null, baseDifficulty: 0, successLoot: false, sanityGain: 3 }
      ]
    },
    feral_dogs: {
      title: "Feral Dog Pack",
      text: "Three thin dogs emerge from behind a pillar. They stand between you and the supplies.",
      enemyDanger: 18,
      choices: [
        { id: "intimidate", label: "Shout", stat: "strength", baseDifficulty: 25, successLoot: true, failDamage: 15 },
        { id: "bait", label: "Distract with an Energy Bar", stat: "intelligence", baseDifficulty: 20, successLoot: true, cost: "energy_bar" },
        { id: "retreat", label: "Back away", stat: null, baseDifficulty: 0, successLoot: false, safe: true }
      ]
    },
    armored_shambler: {
      title: "The Tank",
      text: "A large shambler in damaged riot gear blocks the corridor. Its shield is still on its arm.",
      enemyDanger: 45,
      choices: [
        { id: "fight", label: "Fight", stat: "strength", baseDifficulty: 45, successLoot: true, failDamage: 30, failInfection: 20, requiresWeapon: true },
        { id: "sneak", label: "Find another route", stat: "dexterity", baseDifficulty: 40, successLoot: true, failDamage: 20, failInfection: 15 },
        { id: "retreat", label: "Leave", stat: null, baseDifficulty: 0, successLoot: false, safe: true }
      ]
    },
    survivor_hostile: {
      title: "Armed Survivors",
      text: "Two survivors block the path. The taller one demands your bag.",
      enemyDanger: 30,
      choices: [
        { id: "fight", label: "Fight", stat: "strength", baseDifficulty: 45, successLoot: true, bonusLoot: true, failDamage: 25, requiresWeapon: true },
        { id: "negotiate", label: "\"Let's trade instead.\"", stat: "intelligence", baseDifficulty: 35, successLoot: false, peacefulResolve: true },
        { id: "flee", label: "Run", stat: "dexterity", baseDifficulty: 25, successLoot: false, failDamage: 10, safe: false }
      ]
    },
    gas_leak: {
      title: "Gas Leak",
      text: "A gas line hisses somewhere in the dark. Supplies lie near the leak.",
      enemyDanger: 0,
      choices: [
        { id: "careful", label: "Grab the supplies", stat: "endurance", baseDifficulty: 30, successLoot: true, failDamage: 25 },
        { id: "ventilate", label: "Address the leak", stat: "intelligence", baseDifficulty: 35, successLoot: true, bonusLoot: true, apCost: 2 },
        { id: "retreat", label: "Leave", stat: null, baseDifficulty: 0, successLoot: false, safe: true }
      ]
    }
  },

  // ── Mutation Tiers ──────────────────────────────────────────
  mutationTiers: [
    { threshold: 10, name: "Heightened Senses", description: "Colors stand out and distant sounds are easier to place.", effect: { scavengeBonus: 10 }, sanityDrain: 0 },
    { threshold: 30, name: "Unnatural Strength", description: "Your muscles feel denser. Unfamiliar veins show beneath your skin.", effect: { strengthBonus: 3 }, sanityDrain: 3 },
    { threshold: 50, name: "Night Vision", description: "You can see more clearly in the dark. Bright light hurts your eyes.", effect: { nightBonus: 20 }, sanityDrain: 5 },
    { threshold: 70, name: "Feral Instincts", description: "You react to movement before you have time to think.", effect: { combatBonus: 15, dexterityBonus: 3 }, sanityDrain: 10 },
    { threshold: 90, name: "The Change", description: "The change will take three days. The hunger has started.", effect: { countdown: 3 }, sanityDrain: 20 },
    { threshold: 100, name: "Lost", description: "The change is complete. You have turned.", effect: { gameOver: true }, sanityDrain: 100 },
  ],

  // ── Night Events ────────────────────────────────────────────
  nightEvents: [
    { text: "A scream carries across the town. It stops after a few seconds.", sanityEffect: -3 },
    { text: "Rain drums on the roof and fills the collector.", sanityEffect: 1 },
    { text: "You dream of a meal at home, fresh from the stove.", sanityEffect: 2 },
    { text: "Something scratches at the door for hours before moving away.", sanityEffect: -5 },
    { text: "A distant radio plays music. You listen until it fades.", sanityEffect: 4 },
    { text: "A rat crosses your sleeping area. You are too tired to move.", sanityEffect: -1 },
    { text: "Three gunshots sound in the distance. Then the street goes quiet.", sanityEffect: -2 },
    { text: "Moonlight catches the broken windows across the street.", sanityEffect: 3 },
    { text: "You lie awake thinking about the people you lost.", sanityEffect: -4 },
    { text: "A cool breeze slips through the cracks, smelling of rain and ash.", sanityEffect: 0 },
    { text: "An old photo falls from your pocket. You remember the day it was taken.", sanityEffect: 2 },
    { text: "The shamblers sound closer tonight. There are more of them.", sanityEffect: -6 },
  ],

  // ── Raid Events ─────────────────────────────────────────────
  raidEvents: [
    { text: "Looters broke in overnight and took some supplies before fleeing.", stolenItems: 2 },
    { text: "A shambler got through a gap in the defenses. You drove it out, but it injured you.", damage: 15, infection: 10 },
    { text: "Something tested the door all night. The barricade held.", stolenItems: 0 },
  ],

  // ── Flavor / Random Events ─────────────────────────────────
  dailyFlavor: [
    "The air tastes like metal today.",
    "Crows circle overhead. They always know.",
    "You notice new cracks in the wall. The building is settling.",
    "A stray dog watches you from across the street. It looks healthy.",
    "The water in the puddles has a strange, oily sheen.",
    "You find a child's toy in the rubble. You leave it where it is.",
    "The temperature dropped overnight. Winter is coming.",
    "Smoke rises from somewhere in the city. Someone's cooking. Or something's burning.",
    "You see fresh footprints near your shelter. Someone knows you're here.",
    "The sky is a sickly yellow-green. The air stings your throat.",
  ],

  // ── Crafting Recipes ─────────────────────────────────────────
  craftingRecipes: {
    crafted_spear: {
      name: "Improvised Spear",
      result: "crafted_spear",
      ingredients: { kitchen_knife: 1, wood_x2: 1, rope: 1 },
      apCost: 4,
      description: "A crafted spear."
    },
    crafted_club: {
      name: "Nail Club",
      result: "crafted_club",
      ingredients: { wood_x2: 1, nails: 1 },
      apCost: 3,
      description: "A crafted club."
    },
    crafted_shiv: {
      name: "Glass Shiv",
      result: "crafted_shiv",
      ingredients: { broken_bottle: 1, cloth: 1 },
      apCost: 2,
      description: "A crafted glass shiv."
    },
    crafted_axe: {
      name: "Makeshift Axe",
      result: "crafted_axe",
      ingredients: { scrap_x3: 1, wood_x2: 1, duct_tape: 1 },
      apCost: 5,
      description: "A crafted axe."
    },
    crafted_bandage: {
      name: "Improvised Bandage",
      result: "bandage",
      ingredients: { cloth: 2 },
      apCost: 2,
      description: "Clean cloth strips for dressing injuries."
    }
  },

  // ── Regions (Towns) ──────────────────────────────────────────
  regions: {
    desolated_town: {
      name: "Desolate Town",
      description: "Your starting area is a damaged residential neighborhood.",
      travelAP: 0,
      locations: ["convenience_store", "hospital_wing", "pharmacy", "residential", "church"]
    },
    industrial_zone: {
      name: "Industrial Zone",
      description: "Factories and warehouses hold building materials and dangerous encounters.",
      travelAP: 6,
      locations: ["warehouse", "factory_floor", "parking_garage", "fuel_depot"]
    },
    rural_outskirts: {
      name: "Rural Outskirts",
      description: "Scattered farmhouses are quieter and often hold food.",
      travelAP: 8,
      locations: ["farmhouse", "barn", "roadside_store", "water_tower"]
    },
    military_checkpoint: {
      name: "Military Checkpoint",
      description: "Abandoned army positions hold supplies, with a high risk of encounters.",
      travelAP: 10,
      locations: ["police_station", "army_tent", "supply_depot"]
    }
  },

  // ── New Location Data (for new regions) ─────────────────────
  locationsExtra: {
    warehouse: {
      name: "Abandoned Warehouse",
      description: "Rows of shelves stretch into the dark. Something has been nesting here.",
      dangerLevel: 3,
      travelAP: 2,
      lootTable: [
        { item: "scrap_x3", chance: 40 },
        { item: "wood_x2", chance: 30 },
        { item: "duct_tape", chance: 15 },
        { item: "nails", chance: 20 },
        { item: "rope", chance: 15 },
        { item: "wrench", chance: 8 },
      ],
      encounters: ["shambler_guard", "rat_nest", "quiet_search", "collapse_risk"],
      flavor: "Forklifts stand rusting in rows. The loading dock doors are jammed."
    },
    factory_floor: {
      name: "Factory Floor",
      description: "Conveyor belts run between heavy machines. Shambler remains litter the floor.",
      dangerLevel: 4,
      travelAP: 3,
      lootTable: [
        { item: "scrap_x3", chance: 45 },
        { item: "nails", chance: 25 },
        { item: "duct_tape", chance: 15 },
        { item: "improvised_spear", chance: 5 },
        { item: "wrench", chance: 12 },
        { item: "cloth", chance: 15 },
      ],
      encounters: ["pack_shamblers", "armored_shambler", "gas_leak", "quiet_search"],
      flavor: "The assembly line still hums. Somewhere, it has power."
    },
    fuel_depot: {
      name: "Fuel Depot",
      description: "Tanks and pipes crowd the room. Supplies remain among the machinery.",
      dangerLevel: 5,
      travelAP: 3,
      lootTable: [
        { item: "scrap_x3", chance: 35 },
        { item: "duct_tape", chance: 20 },
        { item: "flashlight", chance: 10 },
        { item: "fire_axe", chance: 5 },
        { item: "medkit", chance: 8 },
      ],
      encounters: ["gas_leak", "survivor_hostile", "shambler_guard", "collapse_risk"],
      flavor: "Warning signs cover the walls."
    },
    farmhouse: {
      name: "Abandoned Farmhouse",
      description: "The yard is overgrown and the roof sags. The pantry may still hold food.",
      dangerLevel: 2,
      travelAP: 2,
      lootTable: [
        { item: "canned_food", chance: 30 },
        { item: "rice", chance: 25 },
        { item: "water_bottle", chance: 20 },
        { item: "dried_fish", chance: 20 },
        { item: "hatchet", chance: 5 },
        { item: "cloth", chance: 15 },
        { item: "herbs", chance: 15 },
      ],
      encounters: ["quiet_search", "feral_dogs", "trapped_survivor", "rat_nest", "trader_caravan"],
      flavor: "Feathers lie scattered around the empty chicken run."
    },
    barn: {
      name: "Old Barn",
      description: "Hay bales and rusted tools fill the barn. Something large moved through here.",
      dangerLevel: 3,
      travelAP: 2,
      lootTable: [
        { item: "wood_x2", chance: 35 },
        { item: "rope", chance: 25 },
        { item: "hatchet", chance: 8 },
        { item: "cloth", chance: 20 },
        { item: "nails", chance: 15 },
      ],
      encounters: ["feral_dogs", "shambler_guard", "quiet_search", "rat_nest"],
      flavor: "The rafters creak. Dust drifts through gaps in the boards."
    },
    roadside_store: {
      name: "Roadside Sari-Sari Store",
      description: "The shop is small and packed with stock. Some shelves have been cleared.",
      dangerLevel: 1,
      travelAP: 1,
      lootTable: [
        { item: "canned_food", chance: 25 },
        { item: "energy_bar", chance: 30 },
        { item: "water_bottle", chance: 20 },
        { item: "bandage", chance: 10 },
        { item: "broken_bottle", chance: 15 },
      ],
      encounters: ["quiet_search", "trader_friendly", "feral_dogs"],
      flavor: "Plastic stools sit outside. The chalkboard still lists specials from months ago."
    },
    water_tower: {
      name: "Water Tower",
      description: "The metal tower is rusted. Water remains in the tank above.",
      dangerLevel: 3,
      travelAP: 3,
      lootTable: [
        { item: "dirty_water", chance: 50 },
        { item: "water_bottle", chance: 15 },
        { item: "scrap_x3", chance: 20 },
        { item: "rope", chance: 10 },
      ],
      encounters: ["collapse_risk", "quiet_search", "shambler_guard"],
      flavor: "Moss makes the ladder rungs slippery."
    },
    army_tent: {
      name: "Military Field Tent",
      description: "Torn canvas hangs over overturned cots. Some military gear remains.",
      dangerLevel: 4,
      travelAP: 2,
      lootTable: [
        { item: "bandage", chance: 30 },
        { item: "medkit", chance: 12 },
        { item: "ammo_9mm", chance: 15 },
        { item: "ammo_rifle", chance: 10 },
        { item: "hunting_rifle", chance: 3 },
        { item: "energy_bar", chance: 20 },
      ],
      encounters: ["armored_shambler", "pack_shamblers", "survivor_hostile", "quiet_search"],
      flavor: "Dog tags lie on the ground. There are no bodies nearby."
    },
    supply_depot: {
      name: "Supply Depot",
      description: "The military cache still holds supplies. Others may be searching for it.",
      dangerLevel: 5,
      travelAP: 3,
      lootTable: [
        { item: "medkit", chance: 15 },
        { item: "ammo_9mm", chance: 20 },
        { item: "ammo_shells", chance: 10 },
        { item: "ammo_38", chance: 12 },
        { item: "pistol", chance: 5 },
        { item: "shotgun", chance: 3 },
        { item: "antibiotics", chance: 10 },
        { item: "antiviral", chance: 5 },
      ],
      encounters: ["armored_shambler", "survivor_hostile", "pack_shamblers", "armored_shambler"],
      flavor: "Some crates stamped 'AFP' are open. Others are still sealed."
    }
  },

  // ── Trading Scenarios ────────────────────────────────────────
  tradeEncounters: {
    trader_friendly: {
      title: "Wandering Trader",
      text: "An older man raises his hands and opens his pack. He offers a fair trade.",
      trades: [
        { give: "canned_food", giveQty: 2, receive: "bandage", receiveQty: 1, label: "2 Canned Food → 1 Bandage" },
        { give: "scrap_x3", giveQty: 1, receive: "energy_bar", receiveQty: 2, label: "3 Scrap → 2 Energy Bars" },
        { give: "cloth", giveQty: 1, receive: "water_bottle", receiveQty: 1, label: "2 Cloth → 1 Clean Water" },
      ],
      afterText: "He packs up and disappears down the alley.",
      dangerAfter: false
    },
    trader_desperate: {
      title: "Desperate Survivor",
      text: "A woman clutches her bleeding arm. Her bag is full, and she offers a trade for bandages.",
      trades: [
        { give: "bandage", giveQty: 1, receive: "pistol", receiveQty: 1, label: "1 Bandage → 1 Pistol" },
        { give: "bandage", giveQty: 1, receive: "ammo_9mm", receiveQty: 1, label: "1 Bandage → 6 Rounds (9mm)" },
        { give: "herbs", giveQty: 1, receive: "machete", receiveQty: 1, label: "1 Herbs → 1 Machete" },
      ],
      afterText: "She thanks you and limps away.",
      dangerAfter: false
    },
    trader_suspicious: {
      title: "Shifty Scavenger",
      text: "A man in a torn jacket waves you over. He keeps glancing down the alley.",
      trades: [
        { give: "water_bottle", giveQty: 1, receive: "ammo_shells", receiveQty: 1, label: "1 Water → 4 Shotgun Shells" },
        { give: "canned_food", giveQty: 1, receive: "lockpick", receiveQty: 1, label: "1 Food → 1 Lockpick Set" },
      ],
      afterText: "The deal is done. As you leave, you hear footsteps behind you.",
      dangerAfter: true,
      ambushChance: 40,
      ambushDamage: 15
    },
    trader_caravan: {
      title: "Survivor Caravan",
      text: "A group of survivors stops with a supply cart. They offer to trade.",
      trades: [
        { give: "scrap_x3", giveQty: 2, receive: "medkit", receiveQty: 1, label: "6 Scrap → 1 Medkit" },
        { give: "energy_bar", giveQty: 2, receive: "antibiotics", receiveQty: 1, label: "2 Energy Bars → 1 Antibiotics" },
        { give: "canned_food", giveQty: 3, receive: "shotgun", receiveQty: 1, label: "3 Canned Food → 1 Shotgun" },
        { give: "water_bottle", giveQty: 2, receive: "ammo_9mm", receiveQty: 1, label: "2 Water → 6 Rounds (9mm)" },
      ],
      afterText: "The caravan heads north. They mentioned a safe zone there, though you cannot be sure it exists.",
      dangerAfter: false
    }
  }
};
