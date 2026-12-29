# Phase 2 report

## Built

- A deterministic 16-chunk town block with houses, roads, fences and roof tiles.
- Six moving dummies and fixed phone and laptop workloads.
- A stress view with resolution scaling, timed samples, frame timing and JSON export.
- Automated tests for workload budgets, dummy movement and sample validity.

## Run

Run `npm run dev`, open the printed URL and select **Stress test**. Choose a workload and 100% resolution, then start a 30-second sample. Keep the tab visible. Save the result after the sample. For a phone on the same network, use the network URL printed by Vite if reachable.

Run `npm test`, `npm run build` and `npm run smoke` for automated verification.

## Browser measurements

| Workload | Canvas pixels | Average fps | p95 frame time | Draw calls | Triangles |
|---|---:|---:|---:|---:|---:|
| Phone | 1280 × 720 | 59.9 | 16.9 ms | 81 | 55,368 |
| Laptop | 1002 × 857 | 60.0 | 16.9 ms | 225 | 138,312 |

Both samples met their workload budgets in the browser preview. These measurements came from the preview browser, and the hardware was not identified as either target device. The user previously reported 60 fps on a Galaxy A52 in Phase 1.

## Remaining

Run the phone workload on the Galaxy A52 and the plan's low-end phone target, and the laptop workload on Intel Iris Xe. Device acceptance remains open until those measurements are available. If a target fails, reduce the workload budgets and repeat the sample. Phase 3 has not started.
