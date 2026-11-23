import type { Graph, Planner, Sink } from "./graph";
import { edgeWeight } from "./graph";
type Entry = { node: number; priority: number; cost: number; order: number };
class Heap {
  values: Entry[] = [];
  less(a: Entry, b: Entry) {
    return (
      a.priority < b.priority ||
      (a.priority === b.priority && a.order < b.order)
    );
  }
  push(a: Entry) {
    const v = this.values;
    let i = v.length;
    v.push(a);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(a, v[p])) break;
      v[i] = v[p];
      i = p;
    }
    v[i] = a;
  }
  pop() {
    const v = this.values,
      first = v[0],
      last = v.pop()!;
    if (v.length) {
      let i = 0;
      while (2 * i + 1 < v.length) {
        let c = 2 * i + 1;
        if (c + 1 < v.length && this.less(v[c + 1], v[c])) c++;
        if (!this.less(v[c], last)) break;
        v[i] = v[c];
        i = c;
      }
      v[i] = last;
    }
    return first;
  }
}
export interface PathResult {
  found: boolean;
  path: number[];
  steps: number | null;
  cost: number | null;
  expanded: number;
  discovered: number;
  relaxations: number;
}
export function search(
  g: Graph,
  start: number,
  goal: number,
  planner: Planner,
  trace?: Sink,
): PathResult {
  if (
    !g.edges[start] ||
    !g.edges[goal] ||
    g.open?.[start] === false ||
    g.open?.[goal] === false
  )
    throw Error("Endpoints must be traversable tiles inside the graph");
  let min = Infinity;
  for (const w of g.edgeCosts
    ? [...g.weights, ...Object.values(g.edgeCosts)]
    : g.weights) {
    if (!Number.isFinite(w) || w < 0)
      throw Error("Weights must be finite and nonnegative");
    min = Math.min(min, w);
  }
  const result: PathResult = {
    found: false,
    path: [],
    steps: null,
    cost: null,
    expanded: 0,
    discovered: 1,
    relaxations: 0,
  };
  if (start === goal) {
    return { ...result, found: true, path: [start], steps: 0, cost: 0 };
  }
  const d = new Float64Array(g.edges.length).fill(Infinity),
    parent = new Int32Array(g.edges.length).fill(-1),
    closed = new Uint8Array(g.edges.length);
  const h = (n: number) =>
    planner === "astar" && !g.tunnel
      ? min *
        (Math.abs((n % g.size) - (goal % g.size)) +
          Math.abs(Math.floor(n / g.size) - Math.floor(goal / g.size)))
      : 0;
  const heap = new Heap(),
    queue = [start];
  let cursor = 0,
    order = 0;
  d[start] = 0;
  heap.push({ node: start, cost: 0, priority: h(start), order: order++ });
  while (planner === "bfs" ? cursor < queue.length : heap.values.length > 0) {
    const n = planner === "bfs" ? queue[cursor++] : heap.pop().node;
    if (closed[n]) continue;
    closed[n] = 1;
    result.expanded++;
    trace?.({
      kind: "expand",
      node: n,
      value: d[n],
      text: "Expand vertex " + n + " at distance " + d[n],
    });
    if (n === goal) {
      const path = [n];
      let previous = n;
      while (previous !== start) {
        previous = parent[previous];
        path.push(previous);
      }
      path.reverse();
      return {
        ...result,
        found: true,
        path,
        steps: path.length - 1,
        cost: path
          .slice(1)
          .reduce((a, v, i) => a + edgeWeight(g, path[i], v), 0),
      };
    }
    for (const v of g.edges[n]) {
      const cost = d[n] + (planner === "bfs" ? 1 : edgeWeight(g, n, v));
      if (cost >= d[v]) continue;
      const fresh = !Number.isFinite(d[v]);
      if (fresh) result.discovered++;
      d[v] = cost;
      parent[v] = n;
      result.relaxations++;
      if (planner === "bfs") queue.push(v);
      else heap.push({ node: v, cost, priority: cost + h(v), order: order++ });
      trace?.({
        kind: fresh ? "discover" : "relax",
        node: v,
        other: n,
        value: cost,
        text:
          "From " +
          n +
          " to " +
          v +
          " · g " +
          cost +
          (planner === "astar" ? " · h " + h(v) + " · f " + (cost + h(v)) : ""),
      });
    }
  }
  return result;
}
