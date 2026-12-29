# Phase 1 report

## Built

- Grey-box street, three-room house, vehicle and survivor.
- Grid pathfinding with destination changes while walking.
- Follow, pan, recenter, rotation, zoom and wall modes.
- Mouse and touch pointer handling, object highlighting and vehicle entry menu.
- Run toggle and keyboard controls.

## Run

```powershell
npm run dev
```

For the offline production build, run `npm run build` followed by `npm run preview`.

## Verification

- Automated tests passed for all walkable cells, blocked destinations, interaction approaches, redirecting and camera state.
- Production build and preview smoke check passed.
- Browser preview verified mouse vehicle entry and exit, house entry, keyboard rotation and wall cycling.
- Browser viewport checks covered 390 × 844 and 844 × 390.
- The preview showed roughly 32–35 draw calls and 408–432 triangles in the sampled views. FPS varied with browser activity and is not a target-device benchmark.

## Remaining

Physical touch and two-finger gestures have not been verified. Test both orientations on a real phone and check that objects can be reached without getting stuck. The plan's target laptop and low-end phone performance checks also remain open. Phase 2 has not started.
