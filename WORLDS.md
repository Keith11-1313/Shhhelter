# Environments

The dashboard and game screens show the current region's exterior map. Select a building to enter its separate cutaway interior. Search uses the existing AP and encounter rules. Leaving a view costs no AP.

## Controls

- Drag the map to rotate it. Use + and − to zoom and Reset view to restore the starting view.
- Use W A S D or the on-screen pad to move freely. Up and Down change height.
- Drag inside an interior, or in free view, to look around.
- Choose a location opens a keyboard-accessible list. Back to map returns from an interior.
- Sound is opt-in. The Sound button enables ambient audio and scene transition effects.

The shelter has its own interactive props and temporary playtest mode. Test mode leaves the normal save unchanged.

## Sources

- `tools/build_town.py` builds four regional maps and sixteen location interiors.
- `tools/build_shelter.py` builds the shelter. Both scripts use `tools/scene_geometry.py`.
- Blender sources and GLBs are in `assets/worlds/`. Runtime payloads are in `js/world-*.js`.
- `tools/town-view.js`, `tools/shelter-view.js` and `tools/world-view.js` contain the viewers.
- `tools/scene-catalog.cjs` lists the maps and interiors.

## Rebuild and check

Run Blender in background mode with the output directory after `--`.

```text
blender -b --python-exit-code 1 -P tools/build_shelter.py -- assets/worlds
blender -b --python-exit-code 1 -P tools/build_town.py -- assets/worlds
npm run build:worlds
node tools/check-worlds.cjs
node tools/check-game.cjs
```

Rendering is on demand, and low-power devices use a reduced pixel ratio with shadows disabled. Physical-device frame rates remain unmeasured.
