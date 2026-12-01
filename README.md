# Maze Circuit

**Maze Circuit** is a Pac-Man-inspired arcade game and interactive algorithms learning laboratory. Play through five original maze levels, switch the ghosts' pathfinding planner during a run, and explore visual lessons that use the same production algorithms as the game.

[**Play the live demo**](https://algorthims.vercel.app/play)

## Features

- **Five-level arcade:** Keyboard-controlled gameplay, four ghost personalities, pellets and power-ups, scoring, lives, level progression, and switchable pathfinding planners.
- **Interactive algorithm studio:** Step through searches, replay and pause traces, inspect the frontier, and explore graph fixtures and endpoints.
- **Ten algorithm lessons:** BFS, Dijkstra, A*, DFS maze generation, greedy hints, Minimax, seeded random movement, Fisher–Yates shuffle, collision handling, and FNV-1a hashing.
- **Planner comparison:** Run planners on a shared frozen scenario and inspect routes and search-work measurements.
- **Local-first:** No backend is required. Preferences and saved records are kept in the browser.
- **Project materials:** Read the supplied design documents and presentation in the app's Documentation screen or browse [`Documentations/`](Documentations/).

## Live demo

Play directly in your browser: **https://algorthims.vercel.app/play**

The game is designed primarily for desktop keyboard play. Use **WASD** or the **arrow keys** to move, **Enter** to start, **P** or **Escape** to pause/resume, and **R** to open the restart confirmation.

## Application screens

| Route | Description |
|---|---|
| `/play` | Arcade game, score, lives, five levels, settings, and live planner controls. |
| `/` or `/lab/pathfinding` | Interactive pathfinding studio with replay, pause, step controls, fixtures, and graph inspection. |
| `/lab` | Algorithm library with ten interactive lessons. |
| `/compare` | Compare planners on one frozen scenario with synchronized traces. |
| `/docs` | Browse the project's supplied Word documents and slide presentation. |
| `/about` and `/settings` | Project information and local preferences. |

## Run locally

Requires Node.js and npm. From the repository root:

```bash
cd "Source Code"
npm ci
npm run dev
```

Open the local URL printed by Vite (usually `http://127.0.0.1:5173/`). On Windows PowerShell, use `npm.cmd` if your execution policy prevents running `npm` scripts:

```powershell
cd "Source Code"
npm.cmd ci
npm.cmd run dev
```

## Verify and build

Run these commands from `Source Code/`:

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration
npm run build
npm run test:e2e
```

Or run the full verification sequence:

```bash
npm run verify
```

For end-to-end browser tests, install Playwright's browser binaries once if needed:

```bash
npx playwright install chromium firefox
```

To serve a production build locally, run `npm run build` followed by `npm run preview`. `npm run benchmark` runs the benchmark suite and writes CSV/JSON results.

## Technology

- React 19, TypeScript, and Vite
- Redux Toolkit and React Redux
- React Router
- Canvas 2D for game and graph rendering
- Vitest and Playwright for tests

## Project structure

```text
.
├── Documentations/       Project proposals, requirements, design documents, and presentation
├── Source Code/
│   ├── src/
│   │   ├── application/  Game sessions, lessons, comparisons, and experiments
│   │   ├── config/       Levels and maze configuration
│   │   ├── domain/       Game rules, search algorithms, and deterministic simulation
│   │   ├── infrastructure/ Browser rendering and platform adapters
│   │   └── presentation/ React screens, components, and state management
│   ├── tests/            Unit, integration, and end-to-end tests
│   ├── evidence/         Verification report and visual/test evidence
│   └── package.json      Scripts and dependencies
├── IMPLEMENTATION_PLAN.md
└── README.md
```

For implementation details, usage notes, and the complete command reference, see [`Source Code/README.md`](Source%20Code/README.md). Verification results are recorded in [`Source Code/evidence/TEST_REPORT.md`](Source%20Code/evidence/TEST_REPORT.md).
