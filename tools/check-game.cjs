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
    }
};

const selected = process.argv[2] ? [process.argv[2]] : Object.keys(tests);
for (const id of selected) {
    assert.ok(tests[id], 'Unknown test ' + id);
    tests[id]();
    console.log('PASS ' + id);
}
