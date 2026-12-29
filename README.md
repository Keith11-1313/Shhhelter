# Shhhelter

An isometric, touch and mouse survival game set in a Philippine town. The phase plan is in [SHHHELTER_PHASE_PLAN.md](SHHHELTER_PHASE_PLAN.md).

## Run locally

Install Node.js 20.19+ or 22.12+ (or a newer supported version), then run

```powershell
npm ci
npm run dev
```

Open the URL printed by Vite. For a production build and preview

```powershell
npm run build
npm run preview
```

Run the checks with

```powershell
npm test
npm run build
npm run smoke
```

The production preview registers a service worker on localhost or HTTPS. Once installation completes, the built scene can reload offline. Development mode does not register the worker. A phone accessing a LAN IP over plain HTTP cannot register service workers. Use HTTPS for phone offline testing.

## Structure

- `src/rules` contains rendering-independent logic.
- `src/render` owns Three.js scene and camera setup.
- `src/ui` contains DOM overlays and styles.
- `src/data` contains configuration and content.
- `assets` is reserved for original game assets.
- `tools` contains build and verification scripts.
- `tests` contains automated tests.

## Phase 0 status

The empty orthographic scene displays FPS, draw calls, triangles and time to first rendered frame. The production build generates a versioned offline cache. No gameplay is implemented yet.

Automated checks cover the frame meter and production file serving. Actual WebGL rendering, offline reload and performance on the target laptop and a real low-end phone still require device verification. Phase 0 remains awaiting those checks and approval.

## Phase 1 status

The grey-box street contains a three-room house, a parked vehicle and a walking survivor. Click the ground to walk or select the house or vehicle to approach it. Touch uses one tap to select an object and a second tap to approach it.

Use Q and E or the rotate buttons to turn the camera. Drag to pan, scroll to zoom, and use Recenter to resume following. On touch, use two fingers to pinch or twist. Shift and the Run button toggle running. The Walls button cycles cutaway, up and down.

The browser preview verified mouse vehicle entry and exit, house entry, keyboard rotation and wall cycling. Screenshots were checked at 390 × 844 and 844 × 390. Physical touch, multitouch and target-device performance remain unverified. Phase 1 acceptance is pending those checks.

Automated tests cover walkable-cell reachability, blocked cells, interaction approaches, redirecting while walking and camera state. Run `npm test`, `npm run build` and `npm run smoke` to repeat the automated checks.
