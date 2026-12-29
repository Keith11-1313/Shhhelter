# Phase 2 report

## Built

- A deterministic 16-chunk town block with houses, roads, fences and roof tiles.
- Six moving dummies and fixed phone and laptop workloads.
- A stress view with resolution scaling, timed samples, frame timing and JSON export.
- Automated tests for workload budgets, dummy movement, sample validity and pixel-ratio behavior.

## Run

Run `npm run dev`, open the printed URL and select **Stress test**. Choose a workload and 100% resolution, then start a 30-second sample. Keep the tab visible. Save the result after the sample.

Run `npm test`, `npm run build` and `npm run smoke` to verify the build.

## Measured results

These are browser-preview results. The browser host hardware was not identified as the named phone or laptop.

| Workload profile | Preview result | Draw calls | Triangles | Named-device result |
|---|---:|---:|---:|---|
| Phone profile | 59.9 fps, p95 16.9 ms | 81 | 55,368 | Galaxy A52 not measured in this Phase 2 run |
| Laptop profile | 60.0 fps, p95 16.9 ms | 225 | 138,312 | Intel Iris Xe not measured in this Phase 2 run |

The user reported 60 fps on the Galaxy A52 during Phase 1. That was not a Phase 2 stress-profile measurement. The user said they will test the laptop in a later phase.

## Plan comparison

Both browser-preview profiles were within the planned draw-call and triangle limits. The phone profile targets at least 30 fps and the laptop profile targets 60 fps. The named-device performance requirement remains unverified.

The phone profile now preserves the browser device pixel ratio up to native resolution. Its 75% option applies a 0.75 scale. The laptop profile caps device pixel ratio at 1.5. The browser measurements above were taken before that correction and cannot be treated as measurements of the corrected phone resolution behavior.

## Remaining

Run the phone profile on the Galaxy A52 and the laptop profile on the Intel Iris Xe device. Record the JSON exports or displayed results. Phase 2 device acceptance is still open until both named devices are measured. Phase 3 has not started.
