import { distances, Rng, shuffle, type Graph, type Sink } from "./graph";
export function carve(
  size: number,
  seed: number,
  trace?: Sink,
  reserved?: ReadonlySet<number>,
): string[] {
  if (size < 5 || size % 2 === 0)
    throw Error("Choose an odd maze dimension of at least five");
  const rng = new Rng(seed),
    cells = Array.from({ length: size }, () => Array<string>(size).fill("#")),
    stack = [size + 1];
  cells[1][1] = ".";
  while (stack.length) {
    const n = stack[stack.length - 1],
      r = Math.floor(n / size),
      c = n % size;
    const choices = [
      [r - 2, c],
      [r, c - 2],
      [r + 2, c],
      [r, c + 2],
    ].filter(
      ([y, x]) =>
        y > 0 &&
        x > 0 &&
        y < size - 1 &&
        x < size - 1 &&
        cells[y][x] === "#" &&
        !reserved?.has(y * size + x) &&
        !reserved?.has(((r + y) / 2) * size + (c + x) / 2),
    );
    if (!choices.length) {
      stack.pop();
      trace?.({ kind: "backtrack", node: n, text: "Backtrack from " + n });
      continue;
    }
    const [y, x] = choices[rng.int(choices.length)],
      next = y * size + x;
    cells[(r + y) / 2][(c + x) / 2] = ".";
    cells[y][x] = ".";
    stack.push(next);
    trace?.({
      kind: "carve",
      node: next,
      other: n,
      text: "Carve passage " + n + " → " + next + " · stack " + stack.length,
    });
  }
  for (const n of shuffle(
    Array.from({ length: size * size }, (_, i) => i),
    rng,
  ).slice(0, size * 3)) {
    const y = Math.floor(n / size),
      x = n % size;
    if (
      y > 0 &&
      x > 0 &&
      y < size - 1 &&
      x < size - 1 &&
      !reserved?.has(n) &&
      cells[y][x] === "#" &&
      ((cells[y - 1][x] === "." && cells[y + 1][x] === ".") ||
        (cells[y][x - 1] === "." && cells[y][x + 1] === "."))
    ) {
      cells[y][x] = ".";
      trace?.({ kind: "loop", node: n, text: "Open loop at " + n });
    }
  }
  return cells.map((row) => row.join(""));
}
export function hint(
  g: Graph,
  n: number,
  pellets: Iterable<number>,
  trace?: Sink,
) {
  const d = distances(g, n);
  let best = -1;
  for (const v of pellets) {
    if (
      d[v] >= 0 &&
      (best < 0 || d[v] < d[best] || (d[v] === d[best] && v < best))
    )
      best = v;
    trace?.({
      kind: "candidate",
      node: v,
      value: d[v],
      text: "Pellet " + v + " · distance " + d[v] + " · best " + best,
    });
  }
  return best;
}
export function frightened(
  g: Graph,
  n: number,
  previous: number,
  rng: Rng,
  trace?: Sink,
) {
  const legal = g.edges[n],
    other = legal.filter((v) => v !== previous),
    choices = other.length ? other : legal;
  const next = choices.length ? choices[rng.int(choices.length)] : n;
  trace?.({
    kind: "draw",
    node: next,
    items: choices.slice(),
    text: "Legal moves [" + choices.join(", ") + "] · choose " + next,
  });
  return next;
}
export function tactical(
  g: Graph,
  ghost: number,
  player: number,
  baseline: number,
  trace?: Sink,
  budget = 64,
) {
  let count = 0,
    exhausted = false;
  const cache = new Map<number, Int32Array>();
  function distance(a: number, b: number) {
    let d = cache.get(b);
    if (!d) {
      d = distances(g, b);
      cache.set(b, d);
    }
    return d[a] < 0 ? g.edges.length : d[a];
  }
  function evaluate(
    a: number,
    b: number,
    depth: number,
    max: boolean,
    branch: number[],
  ): number {
    if (++count > budget) {
      exhausted = true;
      return 0;
    }
    if (a === b) return 1000;
    if (depth === 0) return -distance(a, b);
    const children = g.edges[max ? a : b];
    if (!children.length) return -distance(a, b);
    let best = max ? -Infinity : Infinity;
    for (const v of children) {
      if (exhausted) break;
      const lineage = trace ? [...branch, v] : branch;
      const val = max
        ? evaluate(v, b, depth - 1, false, lineage)
        : evaluate(a, v, depth - 1, true, lineage);
      best = max ? Math.max(best, val) : Math.min(best, val);
      trace?.({
        kind: max ? "max" : "min",
        node: v,
        value: val,
        items: lineage,
        text:
          (max ? "MAX" : "MIN") +
          " depth " +
          depth +
          " · move " +
          v +
          " · utility " +
          val,
      });
    }
    return best;
  }
  let best = -Infinity,
    move = baseline;
  for (const v of g.edges[ghost]) {
    const val = evaluate(v, player, 2, false, [v]);
    if (exhausted) return baseline;
    if (val > best) {
      best = val;
      move = v;
    }
  }
  return move;
}
export function contact(
  a: number,
  b: number,
  x: number,
  y: number,
  trace?: Sink,
) {
  const hit = b === y || (a === y && b === x);
  trace?.({
    kind: "collision",
    node: b,
    other: y,
    text:
      "Player " +
      a +
      " → " +
      b +
      " · ghost " +
      x +
      " → " +
      y +
      " · " +
      (hit ? "contact" : "clear"),
  });
  return hit;
}
