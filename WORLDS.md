# Ruined environments

Project Resurgence uses four editable Blender scenes with curved masonry, broken window bays, furnished interiors, scattered debris and vegetation. The game renders them in Three.js. Each game screen opens a different view of the current region.

## Source and runtime

- `tools/build_interiors.py` generates the four scenes.
- `assets/worlds/*.blend` contain editable source scenes.
- `assets/worlds/*.glb` contain the exported geometry.
- `tools/world-view.js` controls the camera, lighting, weathering, quality settings and audio.
- `js/world-view.bundle.js` contains the bundled runtime.
- `js/world-{region}.js` contain the individual, lazily loaded GLB payloads for offline play.
- `assets/worlds/*-hero.webp` are menu illustrations and `*-preview.webp` are WebGL fallbacks.

## Rebuild

Install Node dependencies with `npm install`. Run `blender -b -t 2 -P tools/build_interiors.py -- <absolute-path-to-assets/worlds>`, then `npm run build:worlds`.

To render an illustration, open a scene in background mode with `blender -b assets/worlds/town.blend -P tools/render_ruins.py -- <absolute-output.png>`. Convert the result to WebP for the menu and fallback images.

Run `node tools/check-worlds.cjs` to validate the GLB headers and mesh counts.

## Controls and performance

Drag to look around, use the zoom controls or keyboard arrows, and reset the view from the scene toolbar. Sound is opt-in. Automatic quality reduces resolution, disables dynamic weather effects and removes shadow rendering on low-power devices. WebGL failures show a static regional illustration. Rendering stops when the scene or tab is hidden.

Physical-device frame rates remain unmeasured.
