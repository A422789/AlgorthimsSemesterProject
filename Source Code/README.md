# Maze Circuit

Ahmed Ayyad · SAP ID 71584 · Pac-Man-inspired university algorithms project.

Maze Circuit combines a five-level keyboard arcade game with a laboratory for ten algorithms. The game, teaching views and benchmark worker use the same TypeScript search and behavior functions. All assets and computations run locally after installation.

## Start on Windows

From the project root in PowerShell:

```powershell
cd "Source Code"
npm.cmd ci
npm.cmd run dev
```

Open the local address printed by Vite, usually **http://127.0.0.1:5173/**. The home screen is the pathfinding studio. Select **Play arcade**, or open **/play** directly. On a machine with the dependencies already installed, only the dev command is needed. In shells where npm is available normally, use `npm` in place of `npm.cmd`. The verified toolchain was Node 24.12.0 and npm 11.6.2. Stop a dev server with Ctrl+C in its terminal.

## Play

Enter starts a round. Use WASD or arrow keys to queue the next legal turn. P or Escape pauses or resumes the round. R opens restart confirmation. Select **Next level** after clearing the last collectible. The arcade uses original mazes and Canvas sprites styled after classic maze-chase cabinets, with blue wall outlines, cream pellets, and an animated directional player.

Blinky, Pinky, Inky, and Clyde appear in all five levels. They leave the central ghost house through its pink gate at staggered intervals. Eaten ghosts return through the same gate as eyes, regenerate at their own spawn positions, and wait two seconds before leaving. The player stays in the exterior corridors. Pause freezes release, regeneration, and frightened timers.

The square mazes measure 21, 23, 25, 27, and 29 tiles. A continuous corridor runs along the closed outer wall, and each interior wall block and the ghost house have a walkable loop around them. Levels three and five use seeded randomized DFS with backtracking and open extra passages between the resulting walls to keep those loops clear. The educational tunnel demonstration and BM-05 continue to use wraparound.

The Session panel has a **Mute** button for the arcade sound effects. The choice persists across visits. **Restart run** keeps your saved high score and preferences. **Reset saved data** clears them and brings you back to Level 1 with the default seed after confirmation.

The arcade plays short samples when a new run starts, a small pellet is collected (alternating between two clips), a power pellet activates, a frightened ghost is caught, a life is lost, or a level is cleared. The last life uses a distinct game-over cue. Movement through empty corridors is silent. The original PAC-MAN also used a chase siren and intermission music. Maze Circuit uses action-triggered effects from a CC0 8-bit pack. [Official playable PAC-MAN Doodle](https://doodles.google/doodle/30th-anniversary-of-pac-man/) · [Sample credits](public/assets/arcade-audio/CREDITS.txt)

Start with three lives. Small pellets award 10 and power pellets award 50. During one power interval successive captures award 200, 400, 800 and 1600. Ghosts turn blue when frightened and flash just before the interval expires. A ghost eaten during that interval remains immune to it after respawn. Clear level five to win. Change BFS, Dijkstra or A* in the control rail while playing or paused. Turn on **Ghost target lines** above the board to draw a straight, color-coded line from each moving ghost to its current goal. Minimax, the Greedy hint, and search history have independent switches. Select a ghost and **Compare this chase** to compare routes on the graph allowed for its current state. Leaving gameplay suspends the player session. All ten educational algorithms remain accessible from the algorithm library.

## Screens

| URL | Use |
|---|---|
| / or /lab/pathfinding | Completed example search. Replay, pause, step, switch planners, choose a fixture/endpoints/seed or inspect the frontier. Drag or focus the graph and use arrow keys to pan. Home or double-click resets pan. |
| /play | Arcade, score, lives, five levels, settings, session and live planner controls |
| /lab | A contents list links to ten full-width interactive cards, e.g. /lab#shuffle. Each card explains the algorithm in English and includes an SVG example, reversible steps and a complexity table. Individual studio lessons also open at /lab/ID. |
| /compare | Freeze one scenario, select planners, synchronize traces and inspect real route/work measurements. |
| /docs | Read the seven original Word documents and the seven-slide presentation, or download any of the eight originals. The viewer and files run locally. |
| /about, /settings | Project credits and local preferences |

## Ten production algorithms

| Lesson ID | Role | Check in the interface |
|---|---|---|
| bfs | Default unit-step pursuit | FIFO frontier and shortest edge count |
| dijkstra | Least-cost route using a binary heap | Edge weights and tentative distances |
| astar | Goal-directed search with an admissible heuristic | g/h/f in trace steps; zero heuristic where tunnels invalidate Manhattan |
| dfs | Seeded backtracking maze generation | Stack, carving and opened loops |
| greedy | Nearest reachable pellet advice | Candidate distances and deterministic ties |
| minimax | Bounded tactical choice for Red | Three-ply alternating MAX/MIN branches and utilities |
| random | Legal frightened movement | Eligible choices and actual seeded selections |
| shuffle | Fisher–Yates power-pellet placement | Array after each index swap |
| collision | Legal contact and crossed-edge resolution | Before/after actor positions and contact result |
| hash | Canonical state verification | UTF-8 bytes and FNV-1a accumulator |

Lessons include pseudocode, complexity, edge cases and a lazily loaded view of the actual source module. In the search graph yellow marks the current operation, violet marks expanded vertices and cyan marks the final path. Edge pills show traversal cost. The badges under vertices show search distance. Text labels and the trace narrative supplement color.

## Planner comparison and benchmark evidence

Search order for ties is up, left, down, right. BFS minimizes edge count. With unequal weights, compare total route cost for Dijkstra and A*. A disconnected pair of legal endpoints can yield a valid no-path outcome with null path metrics. A blocked endpoint is an input error.

To reproduce the release measurements from the command line, run `npm run build` and `npm run benchmark`. The command runs BM-01 through BM-06 with seed 71584, all three planners, 10 warm-ups and 30 recorded trials per planner.

The comparison dashboard times one trace-free invocation per planner for quick inspection. The command-line benchmark times trace-free production calls with performance.now in a Web Worker, rotating planner order and batching short calls. Its JSON carries scenario data, fingerprint, source revision, versions, execution environment, raw rows and aggregates. CSV carries one row per recorded trial with scenario provenance. Median, mean, nearest-rank p95 and extrema are based on those rows. Timings are specific to the execution environment. See [measured runs](results/) and [release verification](evidence/TEST_REPORT.md).

## Architecture and source layout

React + strict TypeScript + Vite, Redux Toolkit + React Redux, React Router, Canvas 2D, CSS variables and component styles. No backend is needed.

- `src/domain/` owns graph rules, search, actor logic, deterministic ticks, random decisions and hashing. It runs headlessly.
- `src/config/` owns fixed map assets, level construction, spawn protection and generated-map validation.
- `src/application/` builds real lesson traces and frozen experimental fixtures, validates trials, measures through an injected timer and aggregates results.
- `src/infrastructure/` owns Canvas drawing and its background cache, the browser measurement adapter and the worker entry point.
- `src/presentation/` owns React screens, graph drawing, trace figures, keyboard/RAF lifecycle and source references. The Redux store binds application requests to the game session. Four slices handle the HUD, preferences, lesson controls and comparison. Only changed HUD fields are dispatched; per-frame position data remains in the simulation.
- `tests/` contains unit, React integration and two-browser acceptance tests. `scripts/benchmark.mjs` bundles the measurement worker on demand, writes its CSV/JSON output and profiles the production arcade.
- The [implementation plan](../IMPLEMENTATION_PLAN.md) and [eight supplied references](../Documentations/) are one directory above this app. Current implementation groups related domain functions into shared modules; its public contracts and routes are documented here.

## Verification commands

Run from this directory. On a new workstation install browser binaries once with `npx playwright install chromium firefox`. Browser binaries and npm packages require network access for the first download.

| Command | Result |
|---|---|
| npm run dev | Vite development server with hot reload |
| npm run typecheck | Strict TypeScript check |
| npm run lint | ESLint and checks on core-layer imports |
| npm run test:unit | Algorithm, map, gameplay and experiment tests |
| npm run test:integration | React, Redux, storage and frame-loop lifecycle tests |
| npm run build | Production site under dist/ |
| npm run preview | Serve the production build locally |
| npm run test:e2e | Playwright runs against the built site in Chromium and Firefox. Build first. |
| npm run verify | Typecheck, lint, both Vitest suites, build, then both browser projects |
| node scripts/playthrough.mjs | Replay the historical five-level recording with its original arcade source revision |
| npm run benchmark | Run BM-01–06 on the built site, export raw CSV/JSON, then capture browser frame timing |

The E2E suite starts its own preview on port 4184. Set MAZE_TEST_PORT to another unused port if needed. To preserve the checked-in browser report, run `npm run test:e2e -- --reporter=list`. Screenshots from the suite go to Playwright’s test output directory. Experiment evidence is written to a new timestamped directory per run. Ordinary gameplay does not create files.

The recording at `evidence/campaign.json` documents a victory on the previous arcade layout and simulation. The redesigned campaign has different routes, ghost timing, and simulation fingerprints. Current unit tests verify deterministic replay across independently scripted runs.

## Static deployment and limits

For Vercel or Netlify set the project/base directory to **Source Code**, build command to **npm run build**, and publish directory to **dist**. The included SPA rewrites support direct navigation to /play and other screens. Verify a deep link and a document download on the chosen host. This delivery was verified on localhost.

Gameplay targets a desktop keyboard. Small-screen navigation and teaching views are supported. A full online service, touch movement, competitive score verification and a recorded video are outside this delivery. Browser storage can be denied; preferences and best scores then remain session-local. FNV-1a can collide and local records are editable. Reproduce deterministic behavior with the same seed, configuration, inputs and algorithm version. Rendered FPS and timing measurements vary by machine.

