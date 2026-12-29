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
