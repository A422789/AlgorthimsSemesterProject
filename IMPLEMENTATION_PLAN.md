# Pac-Man — Multi-Algorithm Arcade Game

**Implementation plan for Ahmed Ayyad · SAP ID 71584**  
**Status:** The owner authorized Phase 2. The application now runs locally. The [release report](<Source Code/evidence/TEST_REPORT.md>) records build verification, benchmark results and outstanding human review.  
**Project layout:** This plan lives at the project root. The university references live in `Documentations/`. All application code, configuration, tests and implementation evidence belong under `Source Code/`.

## 1. Executive summary

Build a five-level desktop-browser maze game and an educational platform around the same ten algorithm implementations. A player can switch the route planner during a chase. A student can capture that graph, step through the real searches and compare their results under controlled conditions. A deterministic simulation owns the game, React owns its interface, Redux Toolkit coordinates commands and observable results, Canvas draws the world, and a worker runs experiments.

The first playable milestone is Training with legal movement, BFS pursuit, pickups, collision and pause. The release adds all levels and ghost roles, independent hint/tactics switches, ten interactive lessons, comparison, experiments, exports, interactive documentation and a guided university demo. The supplied test report begins at zero executed cases out of fifty.

**Visual direction added at owner request.** The supplied [visualizer screenshot](<Screenshot 2026-11-23 002635.png>) is the visual reference for the application theme and the primary design reference for the pathfinding workspace. Section 8.1 records the image analysis, section 14 specifies how its appearance maps to actual algorithm states, and sections 21 and 28 specify visual acceptance.

## 2. Documentation review and source of truth

| Reference | Authority in this plan |
|---|---|
| [Master Reference v3](Documentations/Pac_Man_Project_Analysis_Master_v3.docx) | Decisions DEC-01–06, routes, inspector, deliverables, demo and change history |
| [Project Proposal](Documentations/Pac_Man_Project_Proposal_Ahmed_Ayyad_71584.docx) | University audience, five levels, ten algorithms, desktop browser scope and submission |
| [SRS](Documentations/Pac_Man_SRS_Ahmed_Ayyad_71584.docx) | Observable behavior FR-01–41, NFR-01–14, AT-01–12, open decisions OD-01–07 |
| [Algorithm Design](Documentations/Pac_Man_Algorithm_Design_Ahmed_Ayyad_71584.docx) | Algorithm contracts, traces, tie policy, metrics, edge cases and correctness |
| [Software Design](Documentations/Pac_Man_Software_Design_Document_Ahmed_Ayyad_71584.docx) | Dependency direction, use cases, tick sequence, storage, snapshots and adapters |
| [Game Design](Documentations/Pac_Man_Game_Design_Document_Ahmed_Ayyad_71584.docx) | Controls, scoring, four personalities, five level profiles, accessibility and GD-01–07 |
| [Test Plan and Test Report](Documentations/Pac_Man_Test_Plan_and_Test_Report_Ahmed_Ayyad_71584.docx) | TC-001–050, QG-01–06, BM-01–06, evidence format and pre-execution status |
| [Seven-slide deck and notes](Documentations/Pac_Man_Presentation_7_Slides_Ahmed_Ayyad_71584.pptx) | Presentation narrative, illustrative art and pending metrics |
| [Owner's PNG reference](<Screenshot 2026-11-23 002635.png>) | Dark workspace, geometry, palette, graph marks, controls, hierarchy and legend |

The owner's latest brief fixes the stack and delivery scope. Use the SRS for behavior and specialists for details. The screenshot governs visual decisions. A graph appearance in the reference does not change which algorithms are valid route planners.

## 3. Goals and scope

Deliver original fixed and generated mazes, keyboard play, legal walls/tunnels, score/lives/high score, four pursuit roles, power effects, independent planner/tactics/hint/overlay controls, a reproducible Lab, dashboard, experiment runner, CSV/JSON, presenter, interactive docs, README and test evidence. Target students, players, instructors and developers reproducing the experiments. Require desktop keyboard operation and usable narrow layouts. Accounts, multiplayer, backend/database, cloud leaderboard and touch gameplay are outside v1. The owner selected an optional recorded video. A deterministic demo and locally bundled screenshots are release items.

## 4. Final technology stack

Use React, strict TypeScript/TSX, Vite, React Redux, Redux Toolkit, React Router, CSS Modules and shared CSS custom properties. Render the game with Canvas 2D inside React. Render the graph with Canvas 2D plus semantic HTML for its controls, legend, status, accessible step narrative and numeric table. Use browser RAF, localStorage, module Web Workers, performance.now and local downloads. Use Vitest, React Testing Library, Playwright Chromium/Firefox, TypeScript and ESLint. Pin compatible versions and record the tested Node/npm versions with the first lockfile. Build a static dist directory with deep-link fallback for Netlify and Vercel. [Redux Toolkit](https://redux-toolkit.js.org/api/createListenerMiddleware) · [React Redux typing](https://react-redux.js.org/using-react-redux/usage-with-typescript) · [Vite static deployment](https://vite.dev/guide/static-deploy.html)

## 5. Architecture decisions and rationale

Use one modular frontend. Share one graph definition between movement, validation, hints and searches. Freeze scenario DTOs for experiments. Keep the live simulation, presenter and experimental RNGs separate. Use fixed ticks for game decisions, logical steps for teaching and wall-clock timing only for measurements. Instrument the actual algorithms with an optional trace sink. A worker isolates bulk jobs from input and rendering. Construct dependencies in one composition root so headless tests use the production rules with fake timing and storage.

## 6. Clean Architecture layers

- **Domain:** grid and actors, legal edges, rules, targeting, scoring, algorithms, canonicalization and deterministic transitions. Imports pure domain types only.
- **Application:** session lifecycle, commands, events, snapshot capture, level generation, lessons, comparison, experiments and aggregation. Defines external-service ports.
- **Infrastructure:** seeded RNG, RAF scheduler, Canvas adapters, worker transport, clocks, storage and downloads. Implements inner ports.
- **Presentation:** React pages, semantic UI, input bindings, Redux integration and theme. It issues commands and consumes read models. Composition alone constructs concrete services. Lint import boundaries from P1. The renderer consumes the domain's results and presentation styles independently.

## 7. High-level architecture

```mermaid
flowchart TD
  UI[React pages] --> RTK[Typed Redux store and listeners]
  RTK --> APP[Application use cases]
  APP --> SESSION[Game session]
  APP --> CORE[Pure game rules and algorithms]
  SESSION --> CORE
  SESSION -->|Committed HUD changes| RTK
  SESSION -->|Render snapshot| CANVAS[Canvas adapters]
  INPUT[Keyboard and fixed-step scheduler] --> SESSION
  APP --> PORT[Storage, clock, benchmark and download ports]
  PLATFORM[Browser adapters] -. implement .-> PORT
  PLATFORM --> WORKER[Experiment worker]
  WORKER --> CORE
```

## 8. Folder and file structure

Braces enumerate sibling files or directories. Paths below are inside the existing Source Code folder.

```text
README.md, package.json, package-lock.json, index.html, .gitignore
tsconfig{,.app,.node}.json, vite.config.ts, vitest.config.ts, eslint.config.ts
playwright.config.ts, vercel.json, public/_redirects
public/assets/{art,icons,demo}/
src/
  main.tsx
  composition/{createApp,createWorkerApp}.ts
  domain/
    model/{grid,actors,game,level,search,trace}.ts
    ports/{pathfinder,rng,traceSink}.ts
    algorithms/{bfs,dijkstra,aStar,dfsMaze,greedyHint,minimax,frightenedMove,
                fisherYates,collision,hash}.ts
    algorithms/search/{neighbors,heap,reconstruct}.ts
    rules/{movement,pickups,scoring,targets,ghostModes,progression,validateMaze}.ts
    simulation/{createWorld,stepGame,canonicalSnapshot}.ts
  application/
    game/{GameSession,commands,events,hud,generateLevel}.ts
    lab/{LabSession,tracePlayback,scenarios}.ts
    comparison/{freezeScenario,comparePlanners}.ts
    experiments/{contracts,validate,runTrials,aggregate}.ts
    presentation/{scenes,demoSession}.ts
    ports/{clock,preferences,records,benchmarkExecutor,download}.ts
  infrastructure/
    engine/{rafLoop,inputBuffer}.ts
    rendering/{CanvasRenderer,mazeLayer,overlays,graphRenderer}.ts
    adapters/{seededRng,browserClock,localStore}.ts
    workers/{benchmark.worker,workerClient,protocol}.ts
    export/{csv,json,downloadFile}.ts
  config/{levels,fixedMaps,presets,versions}.ts
  presentation/
    app/{App,Providers,Routes}.tsx
    store/{store,hooks,listeners,selectors}.ts
    store/slices/{game,settings,lab,comparison,experiment,presenter}.ts
    pages/{Menu,Play,Lab,Compare,Experiment,Present,Docs,About,Settings}.tsx
    components/{GameCanvas,Hud,PauseMenu,Results,PlannerControls,TraceControls,
                VisualizerWorkspace,GraphLegend,MetricsTable,ValidationMessage}.tsx
    lab/                       dedicated lesson views, graph projection and lesson text
    styles/{tokens.css,workspace.module.css} and component CSS Modules
tests/{unit,integration,e2e,fixtures,setup}/
tests/fixtures/{levels,algorithms,benchmarks,replays,visual}/
scripts/                       benchmark and evidence entry points
results/                       measured exports and methodology
evidence/                      per-build reports, logs and captures
```

### 8.1 Owner's visual reference and design specification

**Reference frame.** The PNG is **1512 × 715 px**. It captures a dense desktop graph workspace during a completed route search. The very top of the header is cropped. Reconstruct a complete, readable header in the app. Pixel values below are representative RGB samples from the PNG. Antialiasing, glow and local gradients create many intermediate shades. Coordinates and proportions are estimates from that one view.

| Role | Sample / implementation guidance |
|---|---|
| Shell and navigation | Sidebar near-black violet **#07060C**. Header blue-black **#030409**. Active navigation row dark teal **#051E25**, cyan icon/left marker, brighter label. |
| Control surfaces | Control rail **#020202**. Raised engine card **#0F0F0F**. Thin separators around **#101119**. Selected violet tool fill **#351B4B**. Bright selected switch around **#A756F0**. |
| Plot and grid | Near-black violet **#09060D** / **#0C0612** toward near-black at right. Faint grid approximately **#130D19** on the violet side. Scroll thumb around **#2D303B**. |
| Text | Main labels near **#FEFEFF**. Muted reference labels around **#696A70**. For small actionable secondary text use a lighter proposed **#A3A6B3** and check contrast against its actual surface. |
| Search path | Electric cyan **#00F7FF**, with sampled variations **#00F5FF–#00F7FF**. Use a bright solid core and restrained cyan halo. Route weights use bright pills with near-black numbers. |
| Visited | Violet rings approximately **#A457F4** to **#A158FF**, translucent dark-purple centers. Keep ring and label crisp. |
| Active step | Golden yellow approximately **#FFD116** (legend swatch). Use a double ring and the word “Active” when focused. |
| Start and target | Start green around **#5FC989**. Target coral around **#E27478**. Keep explicit START and TARGET text so the endpoints remain identifiable on a cyan path. |
| Secondary edges and weights | Unselected edges dark gray around **#343336**. Neutral weights are small charcoal outlined capsules with light text. The separate dark node-distance tag sits below the circle. |
| Action colors | Abort/stop pairs a **#251515** fill with a red accent around **#EE4743**. Algorithm tile backgrounds sampled near **#030B0D** (cyan), **#0D060E** (plum), **#0A070E** (violet) and **#030C09** (green). Use these as quiet backgrounds with legible foregrounds. |

**Layout at the reference size.** The left navigation occupies about 260 px (17%). A narrow gutter separates it from a roughly 46 px high top bar over the working area. Below the bar, the control rail spans about 365 px (24%) starting near x=289. The plot workspace starts near x=660 and gets the remaining width. The reference's inner plotting viewport is inset roughly 24 px. At 1512 px aim within about ±24 px of the major vertical dividers; reserve space for the graph before enlarging ancillary controls.

- **Navigation:** compact symbol and bold project title at top, stacked icon-and-label destinations, full-width teal selected row and quiet status at the bottom. Use the project's own identity and actual destinations: Play, Lab, Compare, Experiments, Presenter, Docs and Settings. No unrelated data-structure links.
- **Control rail:** group view tools first, playback/engine state second, scenario and algorithm controls third. Use small uppercase monospaced group labels, thin separators, 8–12 px panel corners, segmented auto/manual mode, a primary pause/play control and adjacent step controls. Show an outlined red stop action for an active run. Stack start/goal selectors over a compact algorithm grid. Buttons that edit nodes or links belong only to an editable custom fixture. Disable graph editing on frozen comparisons.
- **Graph workspace:** draw the low-contrast square grid at roughly 40 px spacing in the default graph view. Neutral edges render first, then search edges, then labeled nodes and badges. At reference-scale show roughly 52–58 px diameter circular nodes, 3–4 px state rings, thinner neutral edges and a bright route about 4 px wide. Node IDs sit inside the rings; edge weights sit near edge midpoints; node distances sit below the rings. Distinguish a route edge from a traversal shortcut. Fit the initial fixture, support pan/zoom/reset, keep controls keyboard accessible, and use collision-aware badge placement at tight spacing.
- **Overlays:** HUD toggle toward the upper left, a compact run-status pill toward the upper right, floating legend near the bottom inside the viewport. Reserve inset space so endpoints and weights remain visible. Use an actual success, running or no-path result to drive status. The legend follows the image order **Active / Visited / Path** with corresponding yellow/violet/cyan swatches and distinct markers. Show the roles of additional marks in the HUD.
- **Type and finish:** bold proportional type for the project name and prominent node IDs; compact monospaced text for section labels, run state, queue entries, coordinates and numbers. Suggested locally bundled families are Barlow and IBM Plex Mono with system fallbacks. Use light tracking for uppercase labels and tabular numerals. Reserve glow for state emphasis. Make focus a separate high-contrast outline.
- **Other screens:** gameplay keeps the tile maze and uses the shared shell, HUD, inspector and route-overlay colors. Compare reuses the graph styles with one shared legend and three synchronized panels. Experiments, presenter and docs reuse the surfaces, text hierarchy, focus and controls. A yellow gameplay collectible carries a different meaning from an active search node; the Lab legend appears in trace contexts.
- **Responsive decisions:** at ≥1280 px show expanded navigation, rail and plot. At 900–1279 px collapse navigation to an accessible icon rail and allow the control rail to fold. Below 900 px use compact navigation, expandable controls above a full-width plot, and vertically stacked comparison panels. Preserve endpoints, step actions, focus order and metric access at 390 px. Reduced motion uses static rings and instant state changes. Validate normal text at 4.5:1 and essential graphical marks/controls at 3:1 against adjacent surfaces.
- **Theme ownership:** define semantic colors once in `tokens.css`. Resolve those values into a small immutable drawing palette at the React/Canvas boundary. Use the same role colors in graph marks, HTML controls, legend and accessible metric rows. Store appearance choices in presentation/preferences only. A theme or overlay change cannot alter a path or game fingerprint.

## 9. Redux Toolkit state design

Use configureStore, typed RootState/AppDispatch and pretyped useAppSelector/useAppDispatch. Inject application services into listener middleware. Keep serializability and immutability checks enabled in development. Six slices suffice:

| Slice | Serializable state and main actions |
|---|---|
| game | Session ID, revision and acknowledged HUD projection (phase, score, lives, best, level, pellets, planner and toggles). sessionStarted, hudUpdated, sessionEnded. |
| settings | Versioned preferences such as audio mute, reduced motion and overlays. preferencesLoaded, preferenceChanged, storageUnavailable. |
| lab | Algorithm, frozen scenario, trace ID, cursor, speed, playback status. scenarioSelected, traceReady, stepped, reset. |
| comparison | Snapshot ID, planner subset, synchronized cursor, results, status. comparisonRequested, completed, failed. |
| experiment | Validated config, run ID, progress, record ID, summaries and errors. runRequested, progressed, cancelled, completed. |
| presenter | Scene, independent demo ID, preset and return destination. entered, sceneChanged, demoReset, exited. |

The session owns deterministic positions, routes, timers, RNG and collectibles. RAF owns transient timing and interpolation. Canvas reads the render snapshots directly. Redux gets a coalesced event batch when displayed fields change, including a displayed-second change for a countdown. React keeps form drafts, hover, focus and popovers locally. Memoize selectHud, selectComparisonRows and selectCanExport. Keep heavy immutable traces and raw trial records in their application session under stable IDs.

Planner selection dispatches plannerChangeRequested, invokes GameSession.setPlanner synchronously, and publishes the accepted revision to the HUD immediately, including during pause. Finish any committed edge; the next eligible replan uses the new strategy. Discard old-session events and obsolete worker replies. DevTools captures commands. Replay captures tick-indexed inputs. Persist validated preferences and the maximum score under versioned keys including pacman.highscore.v1. On denied/corrupt storage use session memory and nonblocking feedback.

## 10. Game engine and loop

Use fixed 1/60-second ticks and a maximum five catch-up ticks per frame. Record capped time. Interpolate only for display and clear elapsed-time debt on resume. Start/stop are idempotent. Pause when the document becomes hidden. Clear held keys and stale timing on restore. Use integer sub-tile movement progress with carried remainder.

Each tick buffers input, validates edges, advances actors, resolves pickups, updates power and mode timers, computes eligible future routes, checks overlaps and crossed edges, and commits score/phase/events. A power pickup precedes same-tick contact. Returning/respawning ghosts are harmless. Dangerous simultaneous contacts cost at most one life. Resolve multiple frightened captures in stable ghost-ID order. Collect a final pellet exactly once. Zero lives ends the game; otherwise a cleared level completes even on a life-loss tick. Resetting a life preserves score and consumed pellets.

| Level | Map / active ghosts | Player / normal ghost tiles per second | Frightened | Power pellets |
|---|---|---|---|---|
| Training | Original fixed 21×21, Red and Pink | 5.0 / 3.3 | 8 s | 4 |
| Classic | Original fixed 23×23, four, one paired wrap | 5.0 / 3.6 | 7 s | 4 |
| Random Maze | Seeded DFS 25×25, four | 5.1 / 3.8 | 6 s | 3–4 |
| Pathfinding Lab | Original fixed 27×27, four, alternate routes | 5.1 / 4.0 | 5 s | 3 |
| Final Challenge | Seeded DFS 29×29, four | 5.2 / 4.2 | 4 s | 2–3 |

GDD tuning is the initial playtest baseline. Three lives, pellets +10, power +50, capture chain 200/400/800/1600, new power resets the chain, no extra lives. Last level clears to WON. Enter starts, arrows/WASD queue turns, P/Escape pauses and R requests a confirmed restart. Model MENU, READY, PLAYING, PAUSED, LIFE_RESET, LEVEL_COMPLETE, GAME_OVER and WON explicitly.

## 11. Domain models and TypeScript contracts

| Owner and contract | Fields, invariants and failure behavior |
|---|---|
| Domain · Position, Tile, Maze | Integer row/col, dimensions, immutable row-major terrain, protected/spawn flags and explicit tunnel links. Pellet occupancy belongs to the world. One legal-neighbor function. |
| Domain · GameConfig, LevelConfig | Rules version, seed, geometry/generator, roster, speeds, tick durations, power counts, spawn positions. Validate before world creation. |
| Domain · PacMan, Ghost, GhostState | Current and next tile, integer edge progress, heading. Player has buffered input. Ghost has ID, personality, mode, target, route cursor, planner revision and respawn timer. |
| Domain · GameState | Phase, tick, level, score, lives, occupancy and remaining count, actors, timers, capture combo, active planner/tactics, seed and RNG substream states. Session alone commits world writes. |
| Application · GameEvent | Discriminated kind, session ID, revision, tick and payload. Publish starts, phase changes, pickups, captures, life loss, clear, planner and score updates once per batch. |
| Domain · PathfindingInput, PathfindingStrategy | Immutable graph, endpoints, cost policy, ordered neighbors and optional trace sink. findPath(input) returns PathResult. Malformed input yields validation feedback before search. |
| Domain · PathResult | Found flag, path including endpoints, steps, cost, discovered/expanded/relaxation counts. start=goal yields one node and zero cost, steps and expansions. No path yields an empty path and null public steps/cost. |
| Domain/application · AlgorithmTrace | Schema and algorithm versions, frozen-input hash, ordered discriminated events, logical sequence, pseudocode reference, payload and truncation flag. Replay never depends on frame time. |
| Application · ExperimentConfig | Versioned preset or grid/generator config, seed, endpoints, weights, tunnel policy, tie order, planners, repetitions, warm-ups and trace settings. Field-specific validation. |
| Application · BenchmarkResult | Run/trial IDs, planner, scenario/hash, success/status, deterministic counters, elapsed ms, batch size, versions and execution environment. Distinguish unreachable, cancelled and invalid. |
| Presentation · PresentationState | Scene ID/index, demo preset/session and return route. Demo reset acts only on the presenter's session. |

Worker transport and storage use versioned serializable DTOs. Bind numeric weights to a domain-side cost function after decoding. Never send functions, render coordinates or Canvas handles to a worker.

## 12. Algorithm architecture and integration

Use UP, LEFT, DOWN, RIGHT tie order and stable heap insertion order. Discovered means first frontier insertion; expanded means first valid processing pop, including the goal if popped. Exclude stale heap entries. The start=goal shortcut has zero expansions.

| Algorithm/class | Real production behavior and teaching view | Complexity, time / auxiliary space |
|---|---|---|
| BFS · BC | FIFO shortest steps, queue, depths, predecessors. On weighted inputs calculate actual cost of its step-minimal path. | O(V+E) / O(V) |
| Dijkstra · C | Binary heap, finite nonnegative costs, skip stale entries. Show relaxations and distances; a longer cheaper route can win. | O((V+E) log V) / O(V+E) on these grids |
| A* · C | g+h. Manhattan × minimum cost on plain grids, h=0 with shortcuts or zero minimum. Show g/h/f and frontier. | Same worst-case bound with consistent heuristic |
| DFS · B | Iterative seeded backtracking on odd lattice, bounded loop openings, protected spawns, verify connectivity. Show stack and carving. | O(N) / O(N) for bounded passes |
| Greedy · B | One BFS distance map; select reachable pellet by distance, row, col. Show candidate values, or no hint. | O(V+E+P) / O(V+P) |
| Minimax · A | Bounded junction tactics, utility, MAX/MIN tree, budget and planner fallback. | O(b^d) / O(d) stack plus local state |
| Randomized · B | Seeded uniform choice from legal frightened moves. Avoid reversal when possible; reverse at dead end, wait if isolated. Show candidates/draw. | O(degree) / O(degree), bounded by four |
| Fisher–Yates · B | Uniform bounded draws on distinct eligible tile list; validate k and show array, i, j, swap and chosen cells. | O(N) / O(N) for copied input |
| Collision · B | Legal wall/edge test, pickup, overlap and swept contact. Show before/after, mode and resolved event. | O(G+K) / O(G+K) if recording contacts |
| Hashing · B | FNV-1a 32-bit on versioned, canonical UTF-8. Show included fields, bytes and digest after a meaningful edit. | O(S) time/space plus sorting when required |

The Lab and live game import these same functions. Trace-on/off runs must produce equal answers and work counters. Hash fixtures compare canonical bytes as well as fingerprints.

## 13. Ghost targeting and state machines

Red targets the player. Pink projects up to four tiles ahead. Cyan projects from Red through a point two tiles ahead. Orange chases beyond eight graph steps and otherwise retreats to a corner. Resolve blocked targets deterministically to reachable tiles with row/column ties. Begin with 7 seconds scatter / 20 seconds chase. Power activates frightened state; capture enters returning; house arrival enters respawn; recovery restores scheduled mode. Pause freezes all relevant timers. Independent seeded streams drive generation, placement and frightened movement.

Initial Minimax proposal: Red only in chase mode at junctions, three alternating plies, 64-node deterministic cap. Maximize capture (+1000), otherwise negative graph distance to player; player minimizes. Ties use fixed order. A completed choice constrains one legal edge and the selected planner supplies onward routing. Budget exhaustion uses the baseline route. Replan on junction, invalid route or a relevant target/mode/planner change at a safe boundary. Profile wall time independently.

## 14. Interactive Algorithm Lab

Use /lab for the gallery, /lab/:algorithmId for each lesson and /lab/pathfinding for the flagship visualizer. Every lesson includes purpose, game use, inputs, preset, pseudocode, complexity, edge cases, textual event descriptions and live controls for run/pause/step/speed/reset/replay. Reset preserves scenario and seed. Changing parameters creates a new trace.

**Pathfinding workspace.** Offer maze and graph views of one frozen scenario. For the graph view, map each displayed walkthrough vertex to its actual domain tile ID, each connection to a legal graph edge and each pill to its actual cost. Use a small original walkthrough fixture for the spacious circular-node layout; full-sized levels open in maze view with an optional zoomable graph. Label tunnel edges. Keep positions stable across steps and planners. A visual pan, zoom or HUD toggle never regenerates the input. DFS opens the maze-generation lesson. The interchangeable route solvers are BFS, Dijkstra and A*.

| Trace fact | Drawing and accessible meaning |
|---|---|
| Unseen or discovered/frontier | Neutral node outline; add a distinct dashed marker for frontier. Keep the queue/heap entry available in the HUD. |
| EXPAND | Current step gets a yellow double ring. Previously expanded nodes retain a violet ring. The step narrative names the vertex. |
| RELAX | Update the actual tentative cost and predecessor. Label BFS depth, Dijkstra distance, or A* g/h/f explicitly. A node badge never pretends to be an edge weight. |
| Found route | Draw cyan edges and cyan route-node rings above the visited layer. Preserve START/TARGET text. A weighted BFS result reads “Shortest by steps”; use “Least-cost route” only when justified by the selected solver and inputs. |
| No path / reset | Clear the old cyan route; keep actual search work visible with a no-path status. Reset restores initial node state and cursor. |

Rendering priority is focus and endpoint labels, active-step marker, final path, visited, frontier, neutral. Combine markers when roles overlap. DFS displays its carve stack, shuffle displays array swaps and Minimax displays its decision tree. These views share the theme while retaining their own representations.

## 15. Comparison dashboard

/compare captures one immutable topology, weights, tunnels, endpoints, tie order and resolved ghost target. Display its fingerprint. Give all selected planners that same input. Synchronized controls use a common logical cursor; shorter traces hold their final state. Show found status, steps, cost, discovered/expanded, relaxations, timing method and complexity. Keep planner identity in headings/icons while using the same state colors in every panel. Unit weights support shortest-step comparison. Weighted runs show the step-optimal BFS path's actual cost alongside least-cost results. Timings come from dedicated trace-off runs.

## 16. Experiment mode

/experiment accepts selected planners, authored/generated/custom grids, dimensions, unsigned 32-bit seed, start/goal or ghost target, movement costs, tunnels and repetitions. Provide open, detour, tie, unreachable, weighted, tunnel and frozen moving-target examples. Version BM-01–06. Proposed interactive limits: odd generated dimensions 9–61, 1–500 timed trials per planner. Allow rectangular custom fixtures. Reject invalid bounds/costs/endpoints/tunnels/workload with field feedback. Disconnected legal endpoints are a valid case.

The worker emits run-tagged progress, result, failure or cancellation. Cancel terminates the active job, and a new job gets a fresh identity. If workers are unavailable, yield between short batches and identify the alternate execution context. Export sufficient scenario data to replay. Preserve live state and RNG.

## 17. Presentation mode

/present provides overview, gameplay, ten algorithms, comparison, architecture, experiments and conclusion. Provide keyboard next/back, a per-scene action, preset reset and recoverable return to the player session. Bundle fixed seeds, validated endpoints and genuine local demo screenshots. /docs explains controls, architecture, algorithms, levels, experiments, evidence, limitations and credits with links to implemented modules. /about gives project ownership and course context. Use the supplied deck as reference. Label any optional future video as recorded.

## 18. Benchmarking methodology

1. Freeze canonical map, costs, start/goal, tunnels, generator and algorithm versions, seed, tie policy and input hash. Verify known answers, legal paths and cost before publishing.
2. For release evidence run ≥10 untimed warm-ups and ≥30 measured trials per planner per fixture. Rotate planner order deterministically. Show actual repetition counts for shorter exploratory jobs.
3. Time only the algorithm invocation with performance.now. Exclude cloning, validation, trace creation, Canvas, DOM, worker startup and export. For sub-resolution durations calibrate a common batch size per fixture, record batch duration and divide by operations.
4. Preserve raw rows. Report min, median, mean, max and nearest-rank p95 in ms. Record browser, OS/device if known, build/source fingerprint, fixture, trial, versions, clock granularity, UTC time, execution context and anomalies. Mark unavailable memory measurements explicitly.
5. CSV stores one logical trial per row with full provenance, status and counters; JSON includes schema, scenario, parameters, raw rows, metadata and aggregates. Encode absent metrics as JSON null or documented empty CSV fields. Verify exports against displayed records.
6. Rerun from preset/seed or full scenario. Geometry, paths and counters must reproduce; runtime is environment-specific. BM-01 corridor 21×21, BM-02 branch-heavy 23×23, BM-03 seeded DFS 25×25, BM-04 weighted 27×27, BM-05 wrap 23×23, BM-06 generated stress 29×29.

## 19. Data flow and integration

```mermaid
flowchart LR
  UI[React control] --> A[Redux request] --> L[Listener] --> U[Application use case]
  R[RAF accumulator] --> T[Fixed tick] --> W[Next world] --> C[Interpolated Canvas]
  G[Ghost mode and target] --> M[Optional tactics] --> P[Selected pathfinder] --> E[Legal next edge]
  S[World snapshot] --> B[Canonical bytes] --> H[FNV fingerprint] --> V[Replay verification]
  D[Domain algorithm] --> TR[Optional trace sink] --> LP[Logical playback] --> LAB[Lab view]
  EC[Validated experiment] --> BR[Worker trials] --> RR[Immutable result rows] --> DASH[Dashboard]
  RR --> EX[CSV and JSON]
  K[Keyboard buffer] --> ST[Tick transition] --> EV[Committed events] --> HUD[Redux HUD selector]
```

Simulation and game commands are synchronous; worker runs are asynchronous/cancellable. Snapshot reads never consume live RNG. Storage failure leaves usable memory state. No-path yields safe legal fallback/wait. Gameplay generation can try up to three derived seeds then use a known-valid same-size map, recording effective seed and reason. Invalid experiments report their error and preserve requested conditions.

## 20. Patterns and SOLID

Strategy separates route selection from personality. Explicit state machines make timer and collision precedence testable. Adapters and injected ports isolate storage, scheduling, random draws and workers. Typed event batches notify HUD consumers after a committed transition. Factory functions produce fresh worlds and demo sessions. Keep simple rules as functions. Require the common contract suite before registering a planner.

## 21. Testing and quality assurance

Planned commands from Source Code: npm ci; npm run typecheck; npm run lint; npm run test:unit; npm run test:integration; npm run build; npm run preview; npm run test:e2e; npm run benchmark. Define npm run verify to run type checking, lint, unit, integration, production build and browser tests. Record exit status and environment for each gate.

- Unit: ten algorithm known answers, hand-verified graphs, walls/tunnels, start=goal, weighted detour, illegal costs, 100 seeded mazes, canonical bytes, single pickup, crossing/simultaneous contact, reducer/selectors and deterministic budget fallback.
- Integration: fake-clock pause/restart, Strict Mode mount/unmount, live and paused switch, independent flags, projection consistency, storage denial, isolated comparisons, cancellation races, export round-trip and trace-on/off equivalence.
- Browser: start/move, pause/resume, change planner, restart/clear, visit all lessons, synchronized comparison, real file export and presenter return on production preview. Perform GD-01–07 and keyboard, contrast and reduced-motion checks.
- **Visual QA:** Use an original deterministic weighted walkthrough with fixed positions, endpoints and trace cursor. Capture initial, active, completed, no-path and HUD-collapsed states. At 1512×715 compare beside the owner's PNG using section 8.1 for columns, palette, node/edge/weight hierarchy, controls and legend. Check distinct active/visited/path meaning, correct number placement and endpoint visibility. At 1024×768 and 390×844 check fold/stack behavior, scrolling, focus, readable controls and absence of page-wide horizontal overflow. Capture all three planner panels on one frozen input. Keep approved implementation screenshots as regression baselines; use tolerant comparisons for antialiasing and manual review for reference fidelity.
- Save failed seeds and bug IDs. Each executed case records environment/build, tester/date, expected/actual, status, evidence and retests. Mark unavailable browser evidence BLOCKED with reason.

## 22. Performance and reliability

Measure median FPS, p95 frame time and input latency on a disclosed desktop with representative gameplay and BM-06 in progress. 60 FPS is a target. Cache static maze/grid layers, use indexed graph storage, device-pixel-ratio scaling and event-driven replanning. Cache graph node positions and redraw the static layer only on fixture/layout/zoom change. Limit glow to highlighted marks. Bound trace storage, report truncation and keep exact counters. Dispose RAF, listeners, observers, workers and download URLs. Test navigation, suspension, restart and repeated cancellation.

## 23. Security and data validation

Validate versioned storage, worker messages and experimental DTOs at their boundaries. Check finite numbers, array lengths, dimensions, endpoints, tunnel pairs and work limits. Escape CSV delimiters and neutralize spreadsheet formulas in user-controlled text. Render user labels as text. Assets are local and downloads user-initiated. FNV is a noncryptographic diagnostic fingerprint and may collide; local scores are user-editable.

## 24. Executable implementation roadmap

Each package integrates through the real application, runs its named checks and leaves the build usable. Module names refer to section 8.

| Package / prerequisite | Work, files and integration contract | Acceptance, tests and main risk |
|---|---|---|
| P1 Foundation / owner approval | Tooling, composition, Providers, Routes, store, tokens.css, workspace styles, typed services and static-host fallbacks. | Production menu/deep link, typed action, import rules. Establish sampled palette and accessible tokens early. |
| P2 Graph / P1 | model, ports, neighbors, fixedMaps and seededRng. Freeze coordinates, edge semantics, versions, ties, trace and search contracts. | Known walls/tunnels, invalid endpoints and seed tests. Share one graph implementation. |
| P3 Playable slice / P2 | createWorld, stepGame, movement, scoring, collision, BFS, GameSession, rafLoop, CanvasRenderer, Play and Hud. | Training works end-to-end; fake clock verifies single loop, power/contact order, pause and restart. |
| P4 Algorithms / P2–3 | Remaining algorithms, heap/reconstruct, hash, canonicalSnapshot and trace sink. | Ten contract suites, weighted/wrap/no-path fixtures, shuffle, bounded tactics and trace equivalence. |
| P5 Complete game / P3–4 | targets, ghostModes, generateLevel, validateMaze, progression, levels, live commands. | Play all five stages to victory, test four personalities, counts, 100 seeds and switches without resets. |
| P6 Player UI / P5 | HUD, menus, Results, Settings, inspector, overlays, preferences and localStore. | Accessible controls, immediate HUD, storage failure/reload, visual token consistency and overlay-invariant outcomes. |
| P7 Lab / P4 + P6 | LabSession, tracePlayback, scenarios, ten lessons, VisualizerWorkspace, graphRenderer, GraphLegend. | Ten real traces. Test replay and evidence states in §21 at three widths. Check real weights and endpoint labels. |
| P8 Comparison / P4 + P7 | freezeScenario, comparePlanners, comparison slice, shared playback, MetricsTable. | All panels share one fingerprint and semantics; shorter traces finish cleanly. No effect on live RNG/world. |
| P9 Experiments / P8 | Experiment screen, validation, runTrials, aggregate, worker protocol, CSV/JSON and BM fixtures. | Real samples parse and match UI. Cancel/restart rejects late replies. Profile under BM-06. |
| P10 Presenter/docs / P6–9 | scenes, demoSession, Present, Docs, About, genuine local captures. | Seven keyboard scenes, deterministic reset, valid evidence links and recoverable player session. |
| P11 Release QA / P1–10 | All suites, evidence and results. Fix defects in their owning module. | TC-001–050 status, six quality gates, measured profile, visual comparison, accessibility checks and retests. |
| P12 Delivery / P11 | README, evidence report, measured CSV/JSON, production build and host instructions. | Fresh install/build/preview, deep links, rerunnable demo and benchmark. Report actual deployment status. |

## 25. Dependencies and milestones

P3 is the first playable game, P6 the complete arcade experience, P9 the working educational and measurement platform and P12 the submission candidate. Early Canvas/Redux/BFS integration exercises timing and state ownership before other features depend on them. Freeze tokens and layout at P1, verify the full graph appearance on real events at P7, and review responsive and cross-browser evidence at P11.

## 26. Requirements consistency and traceability

FR and NFR numbers refer to the SRS, TC numbers to the supplied Test Plan. VIS entries are owner-requested additions indexed here for this plan.

| Requirement | Owner / package | Tests | Acceptance |
|---|---|---|---|
| FR-01–04,10 | Session, input, graph / P2–3 | TC-001–004 | Valid start, frozen pause, buffered legal turn and walls/tunnels |
| FR-05–07 | DFS, validator, shuffle / P4–5 | TC-005–007,050 | Reproducible connected levels and unique legal placements |
| FR-08–09 | Pickups, timers / P3,5 | TC-008–009 | Single score and correct frightened window/combo |
| FR-11–13 | Collision, modes, targets / P3–5 | TC-010–013 | One life loss, harmless return, distinct valid targets |
| FR-14–18 | Planners, follower and RNG / P3–5 | TC-014–018 | Correct paths under assumptions, legal fallback and seeded decisions |
| FR-19–20,28–29 | Greedy, Minimax and switches / P4–6 | TC-019–020,028 | Pure hint, bounded tactics and independent toggles |
| FR-21,31 | Frozen comparison / P8 | TC-021 | Immutable snapshot, live state and RNG isolated |
| FR-22 | Canonical data / P4 | TC-022,050 | Equivalent ordering produces equal bytes and hash |
| FR-23–27 | Levels, records, HUD, restart, switching / P3–6 | TC-023–027 | Correct progression, resilient storage, fresh restart, next-replan switch |
| FR-30 | Overlays / P6 | TC-029 | Accurate overlays with equal simulation outcomes |
| FR-32–33 | Lab / P7 | TC-030–031 | Ten demos, deterministic steps and replay |
| FR-34–36 | Comparison and metrics / P8–9 | TC-032–034 | Common input, synchronized panels, units and method |
| FR-37–38 | Experiment, export / P9 | TC-035–036 | Invalid configuration rejected, real exports match |
| FR-39–41 | Presenter, docs, demo / P10 | TC-037–039 | Navigable, recoverable, reproducible classroom demo |
| NFR-01,02,12 | RAF, worker / P9,11 | TC-040–041 | Disclosed frame and responsiveness evidence |
| NFR-03,08,04,05 | Domain and lifecycle / P1–6,11 | TC-042–044 | Known answers, independent core, stable lifecycle and legal imports |
| NFR-06,07 | Browser/data / P6,11 | TC-045–046 | Chromium/Firefox evidence, storage fault handling, privacy |
| NFR-09,10 | UI / P6–11 | TC-047 | Keyboard, contrast, readable labels and reduced motion |
| NFR-11,13,14 | Measurement and docs / P9–12 | TC-048–050 | Measured claims, seeded replay and consistent references |
| VIS-01 · reference screenshot | Shell, tokens and Canvas palette / P1,6,7 | Visual captures + TC-047 | Reference proportions, surfaces, type hierarchy and accessible controls at three widths |
| VIS-02 · reference screenshot | Graph renderer and legend / P7–8 | Visual trace fixtures + TC-031–035 | Yellow active, violet visited, cyan true route, real edge costs, stable labels and correct no-path state |

## 27. Risks, assumptions and decisions for approval

- The early Master narrows planner switching on Training and level four. Follow DEC-01 and SRS FR-27: BFS is the default; all three planners are selectable during play and pause on all levels.
- Treat the Lab, experiments, presenter, Minimax and export as required deliverables under the latest brief. Minimax defaults OFF, as does the Greedy hint.
- Live maze edges cost one. In experiments accept finite nonnegative costs; handle zero costs and tunnel heuristics explicitly. Keep any DFS control associated with generation.
- Use the GDD's proposed tuning, original validated fixed layouts and the Minimax policy in §13 for the first playtest. Record material deviations and retest.
- Use the seven-slide deck supplied. Owner chose optional video. Assume delivery of a verified static build and hosting instructions; a public release needs a destination.
- The single PNG shows a completed desktop graph. Initial, error, keyboard-focus, mobile and reduced-motion states in this plan are design extensions. Exact typeface, animation timing and source CSS cannot be identified from one raster. Reference fidelity and legibility are verified on rendered evidence.
- For TC-040–050 use the procedures in §§18, 21–22 and the traceability matrix. Report the actual device and any blocked browser checks.

## 28. Final acceptance criteria

All Critical/High cases pass, no open blockers, fresh reproducible production build, honest status for all 50 planned cases, representative evidence from both browser families. An evaluator can finish the five levels, switch planner without losing progress, replay a seed, inspect all ten lessons, compare identical inputs, export matching CSV/JSON and complete the guided demo.

At the reference viewport an evaluator can recognize the dark three-region workspace, tool hierarchy, purple visited rings, cyan route/weights, yellow active step, endpoint labels and floating legend. Actual algorithm results drive each mark. Capture the reference-size and responsive cases listed in §21. A keyboard user can read the same facts, navigate controls and recover from no-path. The README matches actual setup, scripts, routes, controls, architecture, credits, limitations, evidence and hosting status.

## 29. Phase 2 execution instructions

Review the plan including §8.1 and the visual gates. Explicit owner approval releases P1–P12. Execute the packages in dependency order, run each acceptance check, correct reproducible defects, and retain build-specific evidence. The final report must distinguish implemented features, tests executed, failures or blocks, measurements, build and actual deployment status, known issues and reproduction instructions.

**Delivery record.** The local release uses the title *Maze Circuit*. Related algorithms share domain modules, gameplay state is exposed through six Redux slices, and component styles use conventional stylesheets with shared theme variables. The [application README](<Source Code/README.md>) records the actual layout and commands. The [release report](<Source Code/evidence/TEST_REPORT.md>) maps the university cases to executed checks and links the recorded five-level victory, browser screenshots and benchmark exports.
