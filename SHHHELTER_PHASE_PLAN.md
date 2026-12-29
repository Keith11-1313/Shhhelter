# Shhhelter: phase-by-phase plan

This is the only plan. It replaces all earlier versions and instructions.

## The game
An isometric point-and-click survival game, played by mouse or touch. You live in an abandoned Philippine town where the infected hunt by sound. Scavenge by day and survive the night in your shelter. A rescue boat arrives after the third night.

Priority: sneaking, then survival, then shelter. Choices support all three.

### Version 1 scope
- One connected town map with 3 enterable buildings: your shelter house, a sari-sari store and a pharmacy.
- Every enterable building is single-storey. Other buildings are scenery and do not light up.
- One infected type. 3 days and nights. A run takes 25 to 30 minutes.
- Later update, not now: police outpost, chapel, upper floors, 7 days, second infected type.

## Rules for the agent
- Do one phase only, then stop and wait for approval.
- New project in a new `shhhelter` folder and repo. Copy no code, models or scripts from the old project.
- Plain JavaScript and Three.js, no framework. Playable offline after first load.
- Keep game rules separate from rendering. Numbers and content go in data files.
- Commit after each task. Never claim something works unless you ran it.
- Report at the end of each phase: what was built, how to run it, measured results, what was not tested.
- Numbers in this plan are starting values. Propose changes with a reason.

## Camera and controls
- 3D with an orthographic, angled camera that follows the survivor. Panning stops following; a recenter button resumes it.
- Rotate with Q and E, on-screen arrows or a two-finger twist. Drag to pan. Scroll or pinch to zoom.
- Wall button: cutaway (default), up, down. Roofs hide while the survivor is indoors.
- Hovering over a usable door, container, building or vehicle outlines it and shows its name. Nothing else lights up.
- Click it and the survivor visibly walks there, then enters or opens a small choice menu.
- Click the ground to walk. A new click changes the destination.
- Phones: first tap highlights a usable object, second tap goes. One tap on the ground walks.
- A Run toggle button (or Shift) switches between quiet walking and loud running.
- The game keeps running while a choice menu is open.
- Infected the survivor cannot see stay hidden, even with walls cut away. Show sound ripples instead.

## Game rules
Day
- A day lasts 5 minutes of play, with a warning at 4 minutes. After dusk, 2 more infected appear.

Noise (radius in tiles; walls halve it)
- Walk 2, quiet search 1, run 6, rip open 7, break glass 10.
- Each noise of radius 6 or more adds 10 to the day's noise score.

Being grabbed
- Tap "Break free" repeatedly within 3 seconds.
- Success: lose 25 health, gain 20 infection, push the infected away.
- Failure: death. Health 0 or infection 100 is also death.
- Medicine restores 40 health. Antiseptic removes 30 infection.

Needs and bag
- Health, hunger, thirst and infection only. No sanity or action points.
- Each night hunger drops 35 and thirst 45. A need at 0 costs 30 health per night.
- Bag holds 8 items. Items: canned food, water, medicine, antiseptic, wood, nails, cloth, pipe, noise maker, flashlight.

Night
- Lasts about 2 minutes. 1 door and 3 windows, each with strength 100.
- Attackers by noise score: under 30, two; 30 to 70, four; over 70, six.
- Bracing is quiet and holds damage. Repairing with wood and nails restores strength but draws one more attacker.
- At 0 strength an infected gets in. Hide, or fight it with the pipe. Each breach also loses 2 stored items.
- You win the night by being alive at dawn.

## World look
- Irregular outline, no visible platform edge. Rice fields, a creek with a footbridge, banana groves, far rooftops and light fog beyond the play area.
- Curved roads, alleys, slopes and steps. Natural barriers such as water, rubble and fences.
- Every building has its own outline and roof. Use a kit of walls, roofs, doors and windows, assembled by hand.
- Low-poly diorama: thick walls, warm lamps, cool shadows, yero roofs, hollow blocks, water drums, tricycles, plants.

## Performance (a pass condition in every phase)
| Target | Low-end phone, 3 to 4 GB RAM | Laptop, Intel Iris Xe |
|---|---|---|
| Frame rate | 30 fps | 60 fps |
| Draw calls in view | under 100 | under 250 |
| Triangles in view | under 60,000 | under 150,000 |
| Render resolution | 0.75x to 1x | native, capped at 1.5x |

- Use as few polygons as possible. Model only what changes the outline; paint or bake the rest.
- Triangle limits: prop 100, furniture 300, vehicle 800, building 1,500, character 1,200. The export script fails if a model exceeds its limit.
- Remove faces that can never be seen from any rotation or cut-away view.
- Bake shadows and lamp light in Blender. Blob shadows under characters.
- One shared 1024px texture atlas. Instance repeats, merge static meshes per chunk, update only what is near.
- Simple outline mesh for highlights. No full-screen effects.
- Compressed `.glb` files (meshopt). First download under 10 MB.
- Settings: Low, High and Auto. Auto lowers resolution first.

## Phases

### Phase 0: setup
- Folders: `src/rules`, `src/render`, `src/ui`, `src/data`, `assets`, `tools`, `tests`.
- Run, build and test commands. Empty scene with an overlay for fps, draw calls, triangles and load time.

Done when: it opens on the laptop and a real low-end phone.

### Phase 1: walking and camera (grey boxes)
- One house with 3 rooms, one vehicle and a short street.
- Camera and controls as described above, including pathfinding and highlighting.

Done when: every usable thing can be reached and entered by mouse and by touch, in portrait and landscape, without getting stuck.

### Phase 2: performance stress test
- A full town block of placeholder shapes at the triangle and draw call budgets, with 6 moving dummies.

Done when: both devices meet the targets. If not, lower the budgets now.

### Phase 3: fun test
- One infected: wander, investigate, chase, search, give up, with an icon for each.
- Noise rings, sound ripples, line of sight, 2 hiding spots, grabbing.
- 3 containers with "Search quietly" or "Rip open", and an exit that lists the loot.
- Rough sounds: footsteps, doors, breaking glass, groans that grow louder as the infected nears. Visual cue for each.

Done when: 3 people play and at least 2 ask to try again. Otherwise change the rules and repeat.

### Phase 4: art slice
- Final-quality shelter house, a piece of street, survivor and infected with animations.
- Blender script to compressed `.glb`.

Done when: you approve the look and both devices still meet the targets.

### Phase 5: survival
- Needs, bag, items, day clock, dusk, automatic save each morning. Death deletes the run.

Done when: a full bag forces a choice, and tests cover needs, inventory, death and loading.

### Phase 6: shelter and night
- Storage, bed, water drum, dusk preparation, night attack and morning report.

Done when: morning to morning works, and a loud day gives a clearly harder night.

### Phase 7: town, choices and ending
- Sari-sari store, pharmacy and the full town map.
- 6 story events with 2 or 3 options and some delayed results, written plainly.
- 3-day difficulty curve and boat ending.

Done when: a run can be finished, takes 25 to 30 minutes, and different choices lead to different results.

### Phase 8: polish
- Final sound, short day 1 tutorial, settings for volume, text size and quality.

Done when: a new player finishes day 1 without help.

### Phase 9: test and release
- 5 playtesters. Fix bugs, then balance. No new features.
- Test Chrome, Edge, Firefox, one Android phone and one iPhone.
- Web release with title screen, credits and asset licenses.

Done when: 10 full runs with no crash or broken save.

## If time runs short
Cut events down to 3, then the pharmacy. Never cut the fun test or the performance test.
