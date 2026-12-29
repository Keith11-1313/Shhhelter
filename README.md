# Shhhelter

An isometric, touch and mouse survival game set in a Philippine town. The phase plan is in [SHHHELTER_PHASE_PLAN.md](SHHHELTER_PHASE_PLAN.md).

## Run locally

Install the project-pinned Node.js version from `.nvmrc` (24.23.0), then run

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
npm run lint
npm run build
npm run check:assets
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

## Continuous integration and deployment

GitHub Actions runs lint, tests, a Pages-subpath build, model triangle checks and the initial download size check on every push and pull request. The Pages workflow deploys only after a successful CI run from `main`.

The project is served under `/Shhhelter/` on GitHub Pages. The local development server remains at the root path. CI pins Node.js to the exact version in `.nvmrc` and pins each GitHub Action to a reviewed commit SHA.

## Phase 1 status

The grey-box street contains a three-room house, a parked vehicle and a walking survivor. Click the ground to walk or select the house or vehicle to approach it. Touch uses one tap to select an object and a second tap to approach it.

Use Q and E or the rotate buttons to turn the camera. Drag to pan, scroll to zoom, and use Recenter to resume following. On touch, use two fingers to pinch or twist. Shift and the Run button toggle running. The Walls button cycles cutaway, up and down.

The browser preview verified mouse vehicle entry and exit, house entry, keyboard rotation and wall cycling. Screenshots were checked at 390 × 844 and 844 × 390. Physical touch, multitouch and target-device performance remain unverified. Phase 1 acceptance is pending those checks.

Automated tests cover walkable-cell reachability, blocked cells, interaction approaches, redirecting while walking and camera state. Run `npm test`, `npm run build` and `npm run smoke` to repeat the automated checks.

## Phase 2 stress test

Select **Stress test** in the game, choose the phone or laptop workload and a resolution scale, then select **Start 30s sample**. Keep the tab visible. **Save result** downloads the completed sample as JSON.

The phone workload preserves native resolution and the laptop workload caps the pixel ratio at 1.5. The 75% option scales that ratio. For comparison with the plan, start at 100%. A sample has a 1-second warmup followed by 30 seconds of frame timing. Hidden tabs or frame gaps over 250 ms invalidate the sample. The displayed target check allows 0.5 fps for refresh-rate rounding.

The full block is kept in view for repeatable counts. The workloads deliberately split static instances into batches to exercise draw-call limits. Six dummies move along the roads. The phone profile preserves native resolution and its 75% option scales that resolution. The laptop profile caps the pixel ratio at 1.5. See [PHASE_2_REPORT.md](PHASE_2_REPORT.md) for preview results and the target-device checks.


