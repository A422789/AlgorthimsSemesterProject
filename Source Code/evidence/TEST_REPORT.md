# Maze Circuit verification report

## 24 November 2026 · English learning cards and PowerPoint handoff

All ten cards now explain the algorithms in English, including their step captions, legends and complexity tables. The in-app presentation mode was removed. Chromium and Firefox verified that its former route reaches the standard missing-page screen and that Documentation still displays the seven-slide PowerPoint file and offers the original download. The production build, type check, lint and all 88 test executions passed. [Browser results](browser-results.json)

## 24 November 2026 · Learning cards and document reader

The production build, TypeScript and lint checks passed. All 88 test executions passed (69 unit, 7 integration, 12 browser). Chromium and Firefox exercised the ten card anchors, Arabic explanations, reversible playback, narrow-screen layout and interactive inputs. Both browsers opened the seven Word files and all seven slides, and downloaded each of the eight original files with identical bytes. The mobile reader's actual-size control enlarged the rendered Word page. The default nine-step Fisher–Yates example reproduced the recording's final order, C D E A B. [Verification log](learning-library-verification.log) · [Browser scenarios](../tests/e2e/library.spec.ts)

## Original release

**23 November 2026 · Ahmed Ayyad · SAP ID 71584**

The production build passed strict TypeScript checking and ESLint. All 79 automated test executions passed. A separate replay completed all five production levels, and the experiment screen produced 540 timed search observations. The build was served on localhost. Owner and instructor usability review remains open.

## Build and test record

| Verification | Observed result |
|---|---|
| Reproducible setup | A separate clean install from the lockfile and production build succeeded. Release tooling was Node 24.12.0 and npm 11.6.2 on Windows. |
| Unit suite | 64 passed across search and behaviors (24), map assets (15), game rules (20) and experiment records (5). |
| Integration suite | 7 passed, covering all ten complete lesson traces, the frame scheduler, session state, presenter isolation, controls and storage failure. |
| Production browser suite | The four user flows passed in both Chromium and Firefox, giving 8 successful executions. |
| Full campaign | Seed 71584 reached victory with 17,520 points and three lives. The recording replays from a fresh session using ordinary directional inputs, start and next-level commands. Final simulation fingerprint `4c650385` at tick 119,398. |
| Visual evidence | Studio at 1512, 1024 and 390 px, stepped search, disconnected route and paused gameplay. Browser checks include horizontal overflow at the two narrower widths. |

Run `npm.cmd run verify` from the application directory to repeat the standard suite. Run `node scripts/playthrough.mjs` for a separate replay that checks each level's score, lives, tick and final fingerprint. The campaign is an automated input recording. First-time human difficulty and classroom presentation feedback require separate observation. [Command output](verification.log) · [Browser results](browser-results.json) · [Campaign recording](campaign.json)

[Desktop studio](studio-desktop.png) · [1024 px](studio-1024.png) · [390 px](studio-390.png) · [Initial trace](studio-initial.png) · [Trace step](studio-step.png) · [Collapsed HUD](studio-hud-collapsed.png) · [1024 × 768](studio-tablet-768.png) · [Three-planner comparison](comparison.png) · [Disconnected graph](no-path.png) · [Gameplay](arcade.png)

## Six measured experiments

Each fixture used seed 71584 and the three production planners. Each planner ran 10 untimed warm-ups and 30 recorded trials per fixture. The UI exported six JSON/CSV pairs from the production Web Worker. The manifest identifies the frozen inputs, browser, operating system and build. [Run manifest](../results/2026-11-23T18-38-40-909Z/manifest.json) · [Raw results and reproduction](../results/2026-11-23T18-38-40-909Z/README.md)

On the weighted detour fixture, all three planners found a 48-step path. BFS chose a route costing 333. Dijkstra and A* both found cost 247, expanding 402 and 399 vertices respectively. These are the outcomes for this input. [Weighted fixture and raw rows](../results/2026-11-23T18-38-40-909Z/BM-04.json)

The Windows host used an i7-13620H with 16 logical cores and 16 GiB RAM. Headless Chromium 159 sampled 150 frames in each of two approximately 2.5-second windows. The median cadence was 59.88 FPS and the p95 frame interval was 16.70 ms at baseline and 16.80 ms under load. The worker completed 52 BM-06 jobs during the loaded window. Three keydown-to-next-frame samples under load ranged from 5.5 to 15.4 ms. These short measurements include browser scheduling. Physical display latency and browser heap use were unavailable. [Frame and input samples](../results/2026-11-23T18-38-40-909Z/profile.json)

## University test catalogue

The case numbers below refer to the supplied [Test Plan and Test Report](../../Documentations/Pac_Man_Test_Plan_and_Test_Report_Ahmed_Ayyad_71584.docx). A group can use multiple automated assertions. “Partial” identifies a procedure with evidence for only part of its acceptance scope.

| Cases | Status | Observed behavior or remaining check |
|---|---|---|
| TC-001–004 | Passed | Start state, frozen pause, buffered turn, walls and paired tunnel. |
| TC-005–007 | Passed | Seeded carve traces and legal power placement. Reachability checked across 100 seeds on each generated level. |
| TC-008–013 | Passed | Single pellet award, timed power, capture combo, simultaneous contacts, returning/respawn transitions and four distinct target policies. |
| TC-014–018 | Passed | Known shortest paths, weighted detours, unreachable and identity routes, tunnel heuristic, blocked goal and cached next hop, seeded legal frightened moves. |
| TC-019–022 | Passed | Reachable hint, bounded tactical fallback, frozen chase capture, canonical ordering and known hash answer. |
| TC-023 | Passed | Five complete maps cleared with actual pickups and enemies in the recorded campaign. Fixture tests also cover simultaneous final pellet and final life. |
| TC-024–029 | Passed | High score survived browser reload. Storage denial preserved the session. HUD, single frame scheduler, planner switching and independent hint/overlay settings were exercised. |
| TC-030 | Passed | Each of the ten lesson routes rendered and stepped in both browser families. |
| TC-031 | Passed | All ten lessons reproduced their full event sequences and outputs on fresh seeded inputs. Browser checks also reset and step each lesson. |
| TC-032–036 | Passed | Common frozen inputs, synchronized stepping, units and counters, invalid seeds/weights/counts, JSON and independently parsed CSV. |
| TC-037–039 | Passed | Presenter controls and session isolation, documentation navigation, production source display, deterministic demo state and local fallback image. |
| TC-040–041 | Measured | Frame distribution and keydown responsiveness on the disclosed host, while idle and while the experiment worker ran. See the linked samples. |
| TC-042–046 | Passed | Known answers, engine lifecycle, layer import checks, Chromium/Firefox flows, local storage and denied-write handling. |
| TC-047 | Partial | Keyboard play and presenter navigation exercised. Chromium exposed a visible keyboard-focus outline and reduced transitions to 0.01 ms with the motion preference enabled. Token contrast was calculated and responsive layouts captured. Screen-reader usability and a full interactive-state accessibility audit remain open. |
| TC-048–050 | Passed | Raw measured exports, versioned inputs, documented reference links, reproducible generation/placement and deterministic simulation fingerprints. |

The main checks can be inspected in the [unit tests](../tests/unit/), [React integration tests](../tests/integration/interface.test.tsx) and [browser scenarios](../tests/e2e/site.spec.ts).

## Visual and classroom acceptance

The desktop studio uses the reference's three-region layout. The graph uses violet visited nodes, cyan route edges and a yellow active step. The palette's sRGB contrast ratios against the plot background are 5.03:1 for violet, 15.09:1 for cyan and 13.78:1 for yellow. The secondary text token on raised panels measures 8.20:1. These checks apply to the named foreground/background pairs. The screenshot comparison and the source tokens are available for the owner's visual review. [Owner reference](<../../Screenshot 2026-11-23 002635.png>) · [Implemented studio](studio-desktop.png) · [Theme tokens](../src/presentation/styles/tokens.css)

QG-01 through QG-04 have automated build, algorithm, gameplay and experiment evidence. QG-06 has logs, captured screens, replay input and measured exports. QG-05 has passed browser flows and remains open for instructor feedback on the walkthrough and first-time playability.

## Handoff

The application uses scoped-by-component stylesheet conventions and shared theme variables. Related domain algorithms share TypeScript modules. Six Redux slices handle observable application state while the simulation keeps per-frame actor positions locally. The arcade targets desktop keyboard input. Local static-host rewrites are included for a future deployment. [Setup, controls, architecture and hosting instructions](../README.md)
