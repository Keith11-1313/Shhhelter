// ============================================================
// PROJECT RESURGENCE: THE SILENT ZONE — Storage (Save/Load)
// ============================================================

const Storage = {
    SAVE_KEY: "project_resurgence_save",
    temporary: false,

    saveGame(state) {
        if (this.temporary) return true;
        try {
            const serialized = JSON.stringify(state);
            localStorage.setItem(this.SAVE_KEY, serialized);
            return true;
        } catch (e) {
            console.error("Save failed:", e);
            return false;
        }
    },

    loadGame() {
        try {
            const serialized = localStorage.getItem(this.SAVE_KEY);
            if (!serialized) return null;
            const state = JSON.parse(serialized);
            const character = state && state.character;
            if (state && (state.gameOver || (character && (
                character.alive === false || character.health <= 0 ||
                character.sanity <= 0 || character.infection >= 100
            )))) {
                this.deleteSave();
                return null;
            }
            return state;
        } catch (e) {
            console.error("Load failed:", e);
            return null;
        }
    },

    hasSave() {
        return this.loadGame() !== null;
    },

    deleteSave() {
        if (this.temporary) return;
        localStorage.removeItem(this.SAVE_KEY);
    }
};
