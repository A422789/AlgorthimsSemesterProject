import { scenario, presets } from "./experiments";
import {
  Rng,
  hash,
  shuffle,
  type Step,
  type Graph,
  type Planner,
} from "../domain/graph";
import {
  carve,
  frightened,
  contact,
  tactical,
  hint,
} from "../domain/behaviors";
import { search, type PathResult } from "../domain/search";
export type LessonId =
  | Planner
  | "dfs"
  | "greedy"
  | "minimax"
  | "random"
  | "shuffle"
  | "collision"
  | "hash";
export const circuit = (seed = 71584) => scenario(presets[8], seed);
export function lessonRun(
  id: LessonId,
  g: Graph,
  start: number,
  goal: number,
  seed: number,
) {
  const steps: Step[] = [],
    trace = (s: Step) => {
      if (steps.length < 16000) steps.push(s);
    },
    rng = new Rng(seed);
  let result: PathResult | undefined,
    output = "";
  if (["bfs", "dijkstra", "astar"].includes(id)) {
    result = search(g, start, goal, id as Planner, trace);
    output = result.found ? "Route found" : "No path";
  } else if (id === "dfs") {
    const rows = carve(9, seed, trace);
    output = rows.length + " × " + rows.length + " maze generated";
  } else if (id === "shuffle") {
    output =
      "Placement order · " +
      shuffle([0, 1, 2, 3, 4, 5], rng, trace).join(" / ");
  } else if (id === "greedy") {
    output =
      "Nearest pellet · " +
      hint(
        g,
        start,
        g.edges.flatMap((e, n) =>
          e.length && n !== start && n % 4 === 0 ? [n] : [],
        ),
        trace,
      );
  } else if (id === "random") {
    let prev = start,
      n = start;
    for (let j = 0; j < 12; j++) {
      const next = frightened(g, n, prev, rng, trace);
      prev = n;
      n = next;
    }
    output = "12 seeded decisions";
  } else if (id === "minimax") {
    const baseline = search(g, goal, start, "bfs").path[1] ?? goal;
    output = "Tactical move · " + tactical(g, goal, start, baseline, trace);
  } else if (id === "collision") {
    const next = g.edges[start][0] ?? start;
    contact(start, next, goal, goal, trace);
    contact(start, next, next, start, trace);
    output = "Crossing detected";
  } else
    output =
      "FNV-1a · " +
      hash({ version: 1, seed, player: start, ghost: goal }, trace);
  trace({ kind: "finish", text: output });
  return { steps, result, output };
}
