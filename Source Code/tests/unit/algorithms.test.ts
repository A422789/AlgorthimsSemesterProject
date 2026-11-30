import { describe, expect, it } from "vitest";
import { levelData } from "../../src/config/levels";
import { levelAnchors } from "../../src/config/fixedMaps";
import {
  carve,
  contact,
  frightened,
  hint,
  tactical,
} from "../../src/domain/behaviors";
import { hash, makeGraph, Rng, shuffle } from "../../src/domain/graph";
import type { Graph, Planner, Step } from "../../src/domain/graph";
import { search } from "../../src/domain/search";

const planners: Planner[] = ["bfs", "dijkstra", "astar"];

/** Independent flood fill; never calls the production search or distance helper. */
function reachable(graph: Graph, start: number) {
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const current = stack.pop()!;
    for (const next of graph.edges[current]) {
      if (seen.has(next)) continue;
      seen.add(next);
      stack.push(next);
    }
  }
  return seen;
}

describe.each(planners)("%s path contract · TC-014/015/016/032", (planner) => {
  it("returns a continuous path, repeatable trace and exact unique-node counters", () => {
    const g = makeGraph(["....", ".##.", "...."], "Loop");
    const first: Step[] = [];
    const result = search(g, 0, 11, planner, (step) => first.push(step));
    const second: Step[] = [];
    expect(search(g, 0, 11, planner, (step) => second.push(step))).toEqual(
      result,
    );
    expect(second).toEqual(first);
    expect(search(g, 0, 11, planner)).toEqual(result);
    expect(result).toMatchObject({ found: true, steps: 5, cost: 5 });
    expect(result.path[0]).toBe(0);
    expect(result.path.at(-1)).toBe(11);
    for (let i = 1; i < result.path.length; i++)
      expect(g.edges[result.path[i - 1]]).toContain(result.path[i]);
    const expanded = first
      .filter((step) => step.kind === "expand")
      .map((step) => step.node);
    expect(expanded).toContain(11);
    expect(result.expanded).toBe(new Set(expanded).size);
    expect(result.discovered).toBe(
      1 + first.filter((step) => step.kind === "discover").length,
    );
  });

  it("distinguishes unreachable endpoints, valid zero-step routes and invalid endpoints", () => {
    const g = makeGraph(["..#.."], "Separated");
    expect(search(g, 0, 4, planner)).toMatchObject({
      found: false,
      path: [],
      steps: null,
      cost: null,
    });
    expect(search(g, 1, 1, planner)).toMatchObject({
      found: true,
      path: [1],
      steps: 0,
      cost: 0,
      expanded: 0,
    });
    expect(() => search(g, -1, 1, planner)).toThrow();
    expect(() => search(g, 0, 5, planner)).toThrow();
    expect(() => search(g, 2, 2, planner)).toThrow();
  });

  it("uses precisely the configured wrap, including the zero-heuristic A* tunnel case", () => {
    const rows = ["#####", ".....", "#####"];
    expect(search(makeGraph(rows, "Paired", true), 5, 9, planner).path).toEqual(
      [5, 9],
    );
    expect(search(makeGraph(rows, "Closed"), 5, 9, planner).steps).toBe(4);
  });
});

describe("weight and tie policies", () => {
  it("prefers UP over LEFT for an equal BFS path", () => {
    expect(
      search(makeGraph(["....", "....", "...."], "Ties"), 5, 0, "bfs").path,
    ).toEqual([5, 1, 0]);
  });

  it("distinguishes a four-step costly route from a six-step cheaper detour", () => {
    const g = makeGraph([".....", "....."], "Detour");
    g.weights[2] = 9;
    expect(search(g, 0, 4, "bfs")).toMatchObject({ steps: 4, cost: 12 });
    for (const p of ["dijkstra", "astar"] as const) {
      expect(search(g, 0, 4, p)).toMatchObject({ steps: 6, cost: 6 });
    }
    g.weights.fill(0);
    expect(search(g, 0, 4, "astar").cost).toBe(0);
  });

  it.each([-1, NaN, Infinity])("rejects unsupported weight %s", (weight) => {
    const g = makeGraph(["..."], "Illegal weight");
    g.weights[1] = weight;
    expect(() => search(g, 0, 2, "dijkstra")).toThrow();
    expect(() => search(g, 0, 2, "astar")).toThrow();
  });
});

describe("DFS level generation and Fisher–Yates placement · TC-005–007/050", () => {
  it("records repeatable carve and backtrack operations", () => {
    const first: Step[] = [];
    const second: Step[] = [];
    const rows = carve(15, 219, (s) => first.push(s));
    expect(carve(15, 219, (s) => second.push(s))).toEqual(rows);
    expect(second).toEqual(first);
    expect(first.some((s) => s.kind === "backtrack")).toBe(true);
    expect(first.some((s) => s.kind === "carve")).toBe(true);
    expect(() => carve(10, 1)).toThrow();
    expect(() => carve(3, 1)).toThrow();
  });

  it.each([3, 5])(
    "connects and protects all objectives across 100 seeds on level %i",
    (level) => {
      for (let seed = 0; seed < 100; seed++) {
        const world = levelData(level, seed);
        const seen = reachable(world.g, world.spawn);
        const protectedCells = new Set(
          levelAnchors(world.g.size).protectedTiles.map(
            (p) => p.row * world.g.size + p.col,
          ),
        );
        const unreachable = [...world.pellets, ...world.power].filter(
          (n) => !seen.has(n),
        );
        expect(unreachable, "seed " + seed).toEqual([]);
        expect(world.fallback, "seed " + seed).toBe(false);
        const returning = reachable(world.pen.returning, world.pen.exit);
        for (const start of world.starts) {
          expect(seen.has(start)).toBe(false);
          expect(returning.has(start)).toBe(true);
          expect(reachable(world.pen.leaving, start).has(world.pen.exit)).toBe(
            true,
          );
        }
        const pickups = [...world.power, ...world.pellets];
        expect(new Set(pickups).size, "seed " + seed).toBe(pickups.length);
        expect(
          pickups.some((n) => protectedCells.has(n)),
          "seed " + seed,
        ).toBe(false);
        expect([level === 3 ? 3 : 2, level === 3 ? 4 : 3]).toContain(
          world.power.size,
        );
      }
    },
  );

  it.each([3, 5])(
    "replays a generated world and power placement on level %i",
    (level) => {
      const a = levelData(level, 71584),
        b = levelData(level, 71584);
      expect(b).toEqual(a);
      expect(levelData(level, 71585).g.edges).not.toEqual(a.g.edges);
    },
  );

  it("preserves the input, permits empty lists and records legal seeded swaps", () => {
    const list = [12, 15, 1, 3, 9];
    const original = list.slice();
    const trace: Step[] = [];
    const result = shuffle(list, new Rng(724), (s) => trace.push(s));
    expect(list).toEqual(original);
    expect([...result].sort()).toEqual([...list].sort());
    expect(shuffle(list, new Rng(724))).toEqual(result);
    expect(shuffle([], new Rng(724))).toEqual([]);
    expect(trace).toHaveLength(list.length - 1);
    for (const step of trace) {
      expect(step.other).toBeGreaterThanOrEqual(0);
      expect(step.other).toBeLessThanOrEqual(step.node!);
    }
  });
});

describe("decisions, collisions and state fingerprints", () => {
  it("selects a reachable nearest pellet and breaks equal-distance ties by row-major position", () => {
    const graph = makeGraph([".....", "#####", "....."], "Food");
    const pellets = new Set([4, 12, 0]);
    expect(hint(graph, 2, pellets)).toBe(0);
    expect([...pellets]).toEqual([4, 12, 0]);
    expect(hint(graph, 2, [12])).toBe(-1);
    expect(hint(graph, 2, [])).toBe(-1);
  });

  it("draws frightened moves from eligible edges and permits reversal only when necessary", () => {
    const graph = makeGraph(["...", "...", "..."], "Junction");
    function sequence() {
      const rng = new Rng(42);
      return Array.from({ length: 30 }, () => frightened(graph, 4, 1, rng));
    }
    const samples = sequence();
    expect(sequence()).toEqual(samples);
    expect(samples.every((node) => [3, 5, 7].includes(node))).toBe(true);
    expect(new Set(samples).size).toBe(3);
    expect(frightened(makeGraph(["..."], "Dead end"), 0, 1, new Rng(1))).toBe(
      1,
    );
    expect(frightened(makeGraph(["."], "Isolated"), 0, 0, new Rng(1))).toBe(0);
  });

  it("selects an immediate Minimax capture and falls back when its node budget is exhausted", () => {
    const g = makeGraph(["....."], "Tactics");
    const trace: Step[] = [];
    expect(tactical(g, 2, 3, 1, (s) => trace.push(s))).toBe(3);
    expect(trace.some((s) => s.kind === "min")).toBe(true);
    expect(tactical(g, 2, 3, 1, undefined, 0)).toBe(1);
  });

  it("detects overlap and exchanged tiles without colliding parallel paths", () => {
    expect(contact(1, 2, 3, 2)).toBe(true);
    expect(contact(1, 2, 2, 1)).toBe(true);
    expect(contact(1, 2, 4, 5)).toBe(false);
  });

  it("fingerprints canonical fields using the FNV-1a UTF-8 known answer", () => {
    expect(hash(null)).toBe("77074ba4");
    expect(hash({ z: 7, a: { b: "☼", a: 1 } })).toBe(
      hash({ a: { a: 1, b: "☼" }, z: 7 }),
    );
    expect(hash({ score: 10 })).not.toBe(hash({ score: 11 }));
  });
});
