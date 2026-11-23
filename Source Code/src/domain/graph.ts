export type Planner = "bfs" | "dijkstra" | "astar";
export type Graph = {
  size: number;
  rows: number;
  edges: number[][];
  weights: number[];
  open?: boolean[];
  edgeCosts?: Record<string, number>;
  tunnel: boolean;
  name: string;
};
export const edgeWeight = (g: Graph, a: number, b: number) =>
  g.edgeCosts?.[Math.min(a, b) + "-" + Math.max(a, b)] ?? g.weights[b];
export type Step = {
  kind: string;
  node?: number;
  other?: number;
  value?: number;
  text: string;
  items?: number[];
};
export type Sink = (event: Step) => void;
export const directions = [
  [-1, 0],
  [0, -1],
  [1, 0],
  [0, 1],
] as const;
export const coord = (g: Graph, n: number) => [
  Math.floor(n / g.size),
  n % g.size,
];
export function makeGraph(
  lines: readonly string[],
  name: string,
  tunnel = false,
): Graph {
  const size = lines[0].length,
    rows = lines.length;
  if (!size || lines.some((r) => r.length !== size))
    throw Error("Map rows must have equal width");
  const edges = Array.from({ length: size * rows }, (_, n) => {
    const y = Math.floor(n / size),
      x = n % size;
    if (lines[y][x] === "#") return [];
    return directions.flatMap(([dy, dx]) => {
      const r = y + dy;
      let c = x + dx;
      if (tunnel && y === Math.floor(rows / 2) && (c < 0 || c >= size))
        c = (c + size) % size;
      return r >= 0 && r < rows && c >= 0 && c < size && lines[r][c] !== "#"
        ? [r * size + c]
        : [];
    });
  });
  return {
    size,
    rows,
    edges,
    open: lines.flatMap((r) => Array.from(r, (c) => c !== "#")),
    weights: edges.map(() => 1),
    tunnel,
    name,
  };
}
export class Rng {
  constructor(public state: number) {
    this.state = state >>> 0;
  }
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }
  int(n: number) {
    if (n < 1 || !Number.isInteger(n)) throw Error("Invalid candidate count");
    const limit = 2 ** 32 - (2 ** 32 % n);
    let v = this.next();
    while (v >= limit) v = this.next();
    return v % n;
  }
}
export function shuffle(list: number[], rng: Rng, trace?: Sink) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
    trace?.({
      kind: "swap",
      node: i,
      other: j,
      items: out.slice(),
      text: "Swap positions " + i + " and " + j,
    });
  }
  return out;
}
export function hash(value: unknown, trace?: Sink): string {
  function stable(v: unknown): unknown {
    if (Array.isArray(v)) return v.map(stable);
    if (v && typeof v === "object")
      return Object.fromEntries(
        Object.entries(v)
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
          .map(([k, x]) => [k, stable(x)]),
      );
    return v;
  }
  const bytes = new TextEncoder().encode(JSON.stringify(stable(value)));
  let h = 2166136261;
  for (const byte of bytes) {
    h = Math.imul(h ^ byte, 16777619) >>> 0;
    trace?.({
      kind: "hash",
      value: byte,
      text: "Byte " + byte + " → " + h.toString(16).padStart(8, "0"),
    });
  }
  return h.toString(16).padStart(8, "0");
}
export function distances(g: Graph, start: number) {
  const dist = new Int32Array(g.edges.length).fill(-1),
    q = [start];
  dist[start] = 0;
  for (let i = 0; i < q.length; i++) {
    const n = q[i];
    for (const v of g.edges[n])
      if (dist[v] < 0) {
        dist[v] = dist[n] + 1;
        q.push(v);
      }
  }
  return dist;
}
