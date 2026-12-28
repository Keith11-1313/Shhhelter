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
    }
};

const selected = process.argv[2] ? [process.argv[2]] : Object.keys(tests);
for (const id of selected) {
    assert.ok(tests[id], 'Unknown test ' + id);
    tests[id]();
    console.log('PASS ' + id);
}
