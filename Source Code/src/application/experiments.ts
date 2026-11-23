import {
  makeGraph,
  Rng,
  hash,
  edgeWeight,
  type Graph,
  type Planner,
} from "../domain/graph";
import { search } from "../domain/search";
import { carve } from "../domain/behaviors";
import { fixedMaps } from "../config/fixedMaps";
export const presets = [
  "BM-01 · Open corridor",
  "BM-02 · Junction maze",
  "BM-03 · Seeded maze",
  "BM-04 · Weighted detour",
  "BM-05 · Wrap tunnel",
  "BM-06 · Stress maze",
  "Disconnected rooms",
  "Equal-cost routes",
  "Circuit network",
];
export function scenario(preset: string, seed: number, size?: number) {
  const i = presets.indexOf(preset);
  if (i < 0) throw Error("Unknown fixture");
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295)
    throw Error("Seed must be an unsigned 32-bit integer");
  const n = size ?? [21, 23, 25, 27, 23, 29, 9, 7, 6][i],
    rng = new Rng(seed);
  if ((i === 2 || i === 5) && (n < 9 || n > 61 || n % 2 === 0))
    throw Error("Generated sizes must be odd, from 9 to 61");
  let lines: readonly string[];
  if (i === 8) lines = ["......", "......", "......", "......"];
  else if (i === 0)
    lines = Array.from({ length: n }, (_, r) =>
      r === Math.floor(n / 2) ? ".".repeat(n) : "#".repeat(n),
    );
  else if (i === 2 || i === 5) lines = carve(n, seed);
  else if (i === 6) lines = ["...#...", "...#...", "...#..."];
  else if (i === 7) lines = [".....", ".###.", "....."];
  else lines = fixedMaps[n];
  const g = makeGraph(lines, preset, i === 4);
  if (i === 3 || i === 8) {
    g.edgeCosts = {};
    for (let a = 0; a < g.edges.length; a++)
      for (const b of g.edges[a])
        if (b > a) g.edgeCosts[a + "-" + b] = 1 + rng.int(i === 8 ? 7 : 12);
  }
  if (i === 8) {
    for (const [a, b] of [
      [1, 2],
      [1, 7],
      [3, 9],
      [4, 5],
      [6, 12],
      [8, 14],
      [10, 11],
      [13, 19],
      [15, 16],
      [17, 23],
      [19, 20],
    ]) {
      g.edges[a] = g.edges[a].filter((v) => v !== b);
      g.edges[b] = g.edges[b].filter((v) => v !== a);
    }
  }
  const floors = g.edges.flatMap((e, n) => (e.length ? [n] : []));
  return {
    g,
    start: i === 4 ? Math.floor(n / 2) * n + 1 : floors[0],
    goal: i === 4 ? (Math.floor(n / 2) + 1) * n - 2 : floors[floors.length - 1],
  };
}
export interface Config {
  g: Graph;
  start: number;
  goal: number;
  seed: number;
  planners: Planner[];
  trials: number;
  warmups: number;
}
export interface Row {
  algorithm: Planner;
  trial: number;
  runtimeMs: number;
  elapsedMs: number;
  batchSize: number;
  found: boolean;
  steps: number | null;
  cost: number | null;
  expanded: number;
  discovered: number;
  relaxations: number;
}
export type RunEnvironment = {
  browser: string;
  cores: number | null;
  context: string;
  version: string;
  sourceRevision: string;
  algorithmVersion: string;
  generatorVersion: string;
  tieOrder: string;
  utc: string;
  memory: string;
  timer: string;
  clockResolutionMs: number | null;
  trace: boolean;
};
export function scenarioFingerprint(
  input: { g: Graph; start: number; goal: number },
  seed: number,
) {
  return hash({
    g: input.g,
    start: input.start,
    goal: input.goal,
    seed,
    tie: "ULDR",
  });
}
export function measureTrials(
  config: Config,
  now: () => number,
  environment: RunEnvironment,
  progress?: (percent: number) => void,
) {
  const { g, start, goal, seed, planners, trials, warmups } = config;
  if (
    !Number.isInteger(trials) ||
    trials < 1 ||
    trials > 500 ||
    !Number.isInteger(warmups) ||
    warmups < 0 ||
    warmups > 100
  )
    throw Error("Trials must be 1–500 and warm-ups 0–100");
  if (
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    !planners.length ||
    new Set(planners).size !== planners.length ||
    planners.some((p) => !["bfs", "dijkstra", "astar"].includes(p))
  )
    throw Error("Choose valid planners and seed");
  if (g.edges.length > 61 * 61) throw Error("Maximum graph size is 61 × 61");
  const inputHash = scenarioFingerprint(config, seed),
    rows: Row[] = [];
  const reference = search(g, start, goal, "dijkstra"),
    shortest = search(g, start, goal, "bfs");
  for (const p of planners) {
    const r = search(g, start, goal, p);
    if (
      r.found !== reference.found ||
      (p === "bfs" ? r.steps !== shortest.steps : r.cost !== reference.cost) ||
      r.path.some((v, i) => i > 0 && !g.edges[r.path[i - 1]].includes(v)) ||
      (r.found &&
        r.cost !==
          r.path
            .slice(1)
            .reduce((a, v, i) => a + edgeWeight(g, r.path[i], v), 0))
    )
      throw Error("Planner failed verification");
    for (let k = 0; k < warmups; k++) search(g, start, goal, p);
  }
  let t = now();
  search(g, start, goal, planners[0]);
  const batchSize = Math.min(
    32,
    Math.max(1, Math.ceil(0.5 / Math.max(0.01, now() - t))),
  );
  for (let trial = 0; trial < trials; trial++) {
    for (let j = 0; j < planners.length; j++) {
      const algorithm = planners[(j + trial) % planners.length];
      t = now();
      let r = search(g, start, goal, algorithm);
      for (let k = 1; k < batchSize; k++) r = search(g, start, goal, algorithm);
      const elapsedMs = now() - t;
      rows.push({
        algorithm,
        trial: trial + 1,
        runtimeMs: elapsedMs / batchSize,
        elapsedMs,
        batchSize,
        found: r.found,
        steps: r.steps,
        cost: r.cost,
        expanded: r.expanded,
        discovered: r.discovered,
        relaxations: r.relaxations,
      });
    }
    progress?.(Math.round((100 * (trial + 1)) / trials));
  }
  const summary = planners.map((algorithm) => {
    const a = rows.filter((r) => r.algorithm === algorithm),
      v = a.map((r) => r.runtimeMs).sort((a, b) => a - b),
      n = v.length;
    return {
      ...a[0],
      min: v[0],
      median: (v[(n - 1) >> 1] + v[n >> 1]) / 2,
      mean: v.reduce((a, b) => a + b, 0) / n,
      max: v[n - 1],
      p95: v[Math.ceil(n * 0.95) - 1],
    };
  });
  return { schemaVersion: 1, config, inputHash, rows, summary, environment };
}
export type Report = ReturnType<typeof measureTrials>;
export function toCsv(r: Report) {
  const rows = r.rows.map((v) => ({
    schemaVersion: r.schemaVersion,
    inputHash: r.inputHash,
    fixture: r.config.g.name,
    seed: r.config.seed,
    start: r.config.start,
    goal: r.config.goal,
    width: r.config.g.size,
    height: r.config.g.rows,
    tunnels: r.config.g.tunnel,
    costModel:
      r.config.g.edgeCosts || r.config.g.weights.some((w) => w !== 1)
        ? "weighted"
        : "unit",
    trials: r.config.trials,
    warmups: r.config.warmups,
    ...v,
    ...r.environment,
  }));
  const field = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return '"' + (/^[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  };
  return [
    Object.keys(rows[0]).join(","),
    ...rows.map((r) => Object.values(r).map(field).join(",")),
  ].join("\r\n");
}
