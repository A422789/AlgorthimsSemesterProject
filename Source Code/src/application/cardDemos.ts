import { carve, contact, frightened, hint } from "../domain/behaviors";
import {
  distances,
  edgeWeight,
  hash,
  makeGraph,
  Rng,
  shuffle,
  type Graph,
  type Planner,
  type Step,
} from "../domain/graph";
import { search } from "../domain/search";
import type { LessonId } from "./lab";

export type Tone =
  "idle" | "current" | "pick" | "done" | "seen" | "blocked" | "path";
export type Mark = {
  id: number;
  x: number;
  y: number;
  label: string;
  tone?: Tone;
  note?: string;
  shape?: "tile" | "cell";
  size?: number;
  actor?: "pac" | "ghost" | "food";
};
type Line = { from: number; to: number; cost?: number; lit?: boolean };
export type CardFrame = {
  caption: string;
  marks: Mark[];
  lines?: Line[];
  readout?: string;
  table?: { headings: string[]; rows: string[][] };
  code?: string;
};
export type Move = "↑" | "←" | "↓" | "→";
export const exampleMoves: Move[] = ["↑", "→", "→", "↓", "→", "→"];
const letter = (n: number) => String.fromCharCode(65 + n);
const join = (values: (string | number)[]) =>
  values.length ? values.join(" → ") : "∅";
const mesh = (
  g: Graph,
  build: (id: number) => Partial<Mark>,
  unit = 38,
): Mark[] =>
  g.edges.map((_, id) => ({
    id,
    x: 270 + ((id % g.size) - (g.size - 1) / 2) * unit,
    y: 113 + (Math.floor(id / g.size) - (g.rows - 1) / 2) * unit,
    shape: "cell",
    size: unit - 3,
    label: "",
    tone: g.open?.[id] === false ? "blocked" : "idle",
    ...build(id),
  }));
function network(weighted: boolean): Graph {
  const edges = [[1, 2], [0, 3, 4], [0, 4], [1, 5], [1, 2, 5], [3, 4, 6], [5]];
  return {
    size: 7,
    rows: 1,
    edges,
    weights: Array(7).fill(1),
    name: "Seven junctions",
    tunnel: false,
    edgeCosts: weighted
      ? {
          "0-1": 2,
          "0-2": 3,
          "1-3": 8,
          "1-4": 6,
          "2-4": 1,
          "3-5": 1,
          "4-5": 2,
          "5-6": 1,
        }
      : undefined,
  };
}
function searchFrames(planner: Planner): CardFrame[] {
  const grid = planner === "astar";
  const g = grid
    ? makeGraph([".....", ".##..", "...#.", "....."], "A* classroom")
    : network(planner === "dijkstra");
  const start = 0,
    goal = g.edges.length - 1,
    events: Step[] = [];
  const result = search(g, start, goal, planner, (e) => events.push(e));
  const names = (n: number) => (grid ? String(n) : letter(n));
  const xy = [
    [45, 113],
    [164, 61],
    [164, 163],
    [282, 46],
    [282, 150],
    [409, 113],
    [503, 113],
  ];
  const known = new Map([[start, 0]]),
    open = new Set([start]),
    closed = new Set<number>();
  const heuristic = (n: number) =>
    Math.abs((n % g.size) - (goal % g.size)) +
    Math.abs(Math.floor(n / g.size) - Math.floor(goal / g.size));
  function snapshot(
    caption: string,
    active = -1,
    path: number[] = [],
  ): CardFrame {
    const tone = (n: number): Tone =>
      path.includes(n)
        ? "path"
        : n === active
          ? "current"
          : closed.has(n)
            ? "seen"
            : open.has(n)
              ? "pick"
              : "idle";
    const marks: Mark[] = grid
      ? mesh(
          g,
          (n) =>
            g.open?.[n]
              ? {
                  label: n === start || n === goal ? "" : names(n),
                  tone: tone(n),
                  actor: n === start ? "ghost" : n === goal ? "pac" : undefined,
                }
              : {},
          45,
        )
      : xy.map(([x, y], n) => ({
          id: n,
          x,
          y,
          label: names(n),
          tone: tone(n),
          note:
            planner === "bfs" && known.has(n) ? "L" + known.get(n) : undefined,
        }));
    const lines: Line[] = g.edges.flatMap((neighbors, n) =>
      neighbors
        .filter((v) => v > n)
        .map((v) => ({
          from: n,
          to: v,
          cost: planner === "dijkstra" ? edgeWeight(g, n, v) : undefined,
          lit: path.some(
            (p, i) =>
              i > 0 &&
              ((path[i - 1] === v && p === n) ||
                (path[i - 1] === n && p === v)),
          ),
        })),
    );
    const priority = (n: number) => known.get(n)! + (grid ? heuristic(n) : 0);
    const frontier = [...open];
    if (planner !== "bfs") frontier.sort((a, b) => priority(a) - priority(b));
    let table: CardFrame["table"];
    if (planner === "dijkstra")
      table = {
        headings: g.edges.map((_, n) => names(n)),
        rows: [g.edges.map((_, n) => String(known.get(n) ?? "∞"))],
      };
    if (grid)
      table = {
        headings: ["Cell", "g", "h", "f"],
        rows: frontier.map((n) => [
          names(n),
          String(known.get(n)),
          String(heuristic(n)),
          String(priority(n)),
        ]),
      };
    return {
      caption,
      marks,
      lines: grid ? lines.filter((l) => l.lit) : lines,
      readout:
        (planner === "bfs" ? "FIFO" : grid ? "Open" : "Priority") +
        "   " +
        join(frontier.map(names)) +
        (grid ? "   |   Closed   " + join([...closed].map(names)) : ""),
      table,
    };
  }
  const frames = [
    snapshot(
      `Start at ${names(start)} with a cost of zero. The goal is ${names(goal)}.`,
      start,
    ),
  ];
  for (const e of events) {
    const n = e.node!;
    if (e.kind === "expand") {
      open.delete(n);
      closed.add(n);
      frames.push(
        snapshot(
          planner === "bfs"
            ? `Take ${names(n)} from the front of the queue.`
            : grid
              ? `Expand ${names(n)} because it has the lowest available f score.`
              : `Settle ${names(n)} because it has the lowest tentative cost.`,
          n,
        ),
      );
    } else {
      known.set(n, e.value!);
      open.add(n);
      frames.push(
        snapshot(
          e.kind === "relax"
            ? `Going through ${names(e.other!)} gives a cheaper route to ${names(n)}. Update its cost to ${e.value}.`
            : `Discover ${names(n)} from ${names(e.other!)} and record its distance as ${e.value}.`,
          n,
        ),
      );
    }
  }
  frames.push(
    snapshot(
      `Follow the parent links to reconstruct the path. It takes ${result.steps} moves and costs ${result.cost}.`,
      -1,
      result.path,
    ),
  );
  return frames;
}
function shuffleFrames(seed: number): CardFrame[] {
  let values = [0, 1, 2, 3, 4];
  function frame(caption: string, fixed: number, i = -1, j = -1): CardFrame {
    return {
      caption,
      marks: values.map((v, n) => ({
        id: n,
        x: 70 + n * 100,
        y: 111,
        label: letter(v),
        note: String(n + 1),
        shape: "tile",
        size: 78,
        tone:
          n >= fixed ? "done" : n === j ? "pick" : n === i ? "current" : "idle",
      })),
    };
  }
  const frames = [frame("Start with five slots. Every slot is available.", 5)];
  shuffle(values, new Rng(seed), (e) => {
    const i = e.node!,
      j = e.other!;
    frames.push(
      frame(
        `Slot ${i + 1} is the last open slot. Draw slot ${j + 1} from the remaining range, 1 through ${i + 1}.`,
        i + 1,
        i,
        j,
      ),
    );
    values = e.items!;
    frames.push(
      frame(
        (i === j
          ? "The draw picked the current slot, so the item stays in place."
          : "Swap the two items.") +
          (i === 1
            ? " Every slot is now fixed."
            : ` Slot ${i + 1} is fixed. Continue to its left.`),
        i === 1 ? 0 : i,
        i === 1 ? -1 : i - 1,
      ),
    );
  });
  return frames;
}
function greedyFrames(): CardFrame[] {
  const g = makeGraph(["........"], "Pellet corridor"),
    food = new Set([0, 4, 7]),
    visited = new Set<number>();
  let at = 3,
    total = 0;
  function frame(caption: string, chosen = -1): CardFrame {
    const d = distances(g, at);
    return {
      caption,
      marks: g.edges.map((_, n) => ({
        id: n,
        x: 45 + n * 64,
        y: 105,
        label: n === at || food.has(n) ? "" : String(n),
        actor: n === at ? "pac" : food.has(n) ? "food" : undefined,
        tone:
          n === chosen
            ? "pick"
            : n === at
              ? "current"
              : visited.has(n)
                ? "seen"
                : "idle",
        note: food.has(n) ? "d=" + d[n] : String(n),
      })),
      lines: g.edges.slice(1).map((_, n) => ({ from: n, to: n + 1 })),
      readout: "Moves   " + total,
    };
  }
  const frames = [
    frame("Pac-Man starts in cell 3. The pellets are in cells 0, 4 and 7."),
  ];
  while (food.size) {
    const target = hint(g, at, food, (e) =>
      frames.push(
        frame(
          `Check the pellet in cell ${e.node}. Its walking distance from Pac-Man is ${e.value}.`,
          e.node,
        ),
      ),
    );
    frames.push(
      frame(
        `The nearest pellet is in cell ${target}. Follow the path toward it.`,
        target,
      ),
    );
    const path = search(g, at, target, "bfs").path;
    for (const n of path.slice(1)) {
      visited.add(at);
      at = n;
      total++;
      if (at === target) food.delete(at);
      frames.push(
        frame(
          at === target
            ? `Reach cell ${at} and collect the pellet.`
            : `Move to cell ${at} on the way to the pellet.`,
        ),
      );
    }
  }
  frames.push(
    frame(
      `The greedy route collected every pellet in ${total} moves. Taking the route 3 → 0 → 4 → 7 would take 10.`,
    ),
  );
  return frames;
}
function dfsFrames(seed: number): CardFrame[] {
  const size = 7,
    g = makeGraph(Array(size).fill(".".repeat(size)), "Maze carve");
  const floor = new Set([8]),
    stack = [8];
  function frame(caption: string): CardFrame {
    return {
      caption,
      marks: mesh(
        g,
        (n) => ({
          tone:
            n === stack.at(-1)
              ? "current"
              : stack.includes(n)
                ? "pick"
                : floor.has(n)
                  ? "done"
                  : "blocked",
          label: n === stack.at(-1) ? "•" : "",
        }),
        28,
      ),
      readout: "Stack   " + join(stack),
    };
  }
  const frames = [frame("Open the first cell and push it onto the stack.")];
  carve(size, seed, (e) => {
    const n = e.node!;
    if (e.kind === "carve") {
      floor.add(n);
      floor.add((n + e.other!) / 2);
      stack.push(n);
      frames.push(
        frame(
          `Remove the dividing wall, enter cell ${n} and push it onto the stack.`,
        ),
      );
    } else if (e.kind === "backtrack") {
      stack.pop();
      frames.push(
        frame(
          stack.length
            ? `Cell ${n} has no unvisited neighbors. Pop it and return to cell ${stack.at(-1)}.`
            : `Pop cell ${n}. The stack is empty and every maze cell has been visited.`,
        ),
      );
    } else {
      floor.add(n);
      frames.push(
        frame(
          `After DFS finishes, the maze generator opens an extra passage at cell ${n} to form a loop.`,
        ),
      );
    }
  });
  return frames;
}
function minimaxFrames(): CardFrame[] {
  const leaves = [3, 7, 5, 9],
    a = Math.min(...leaves.slice(0, 2)),
    b = Math.min(...leaves.slice(2));
  const root = Math.max(a, b),
    winner = root === b ? 2 : 1;
  const xy = [
    [270, 36],
    [148, 105],
    [392, 105],
    [75, 181],
    [216, 181],
    [324, 181],
    [465, 181],
  ];
  const edges = [
    [0, 1],
    [0, 2],
    [1, 3],
    [1, 4],
    [2, 5],
    [2, 6],
  ];
  function frame(caption: string, step: number): CardFrame {
    const active =
      step === 1
        ? [1, 3]
        : step === 2
          ? [2, 5]
          : step === 3
            ? [1, 2]
            : step === 4
              ? [0, winner, winner === 2 ? 5 : 3]
              : [];
    const labels = [
      step === 4 ? String(root) : "MAX",
      step >= 1 ? String(a) : "MIN",
      step >= 2 ? String(b) : "MIN",
      ...leaves.map(String),
    ];
    return {
      caption,
      marks: xy.map(([x, y], i) => ({
        id: i,
        x,
        y,
        label: labels[i],
        tone: active.includes(i) ? (step === 4 ? "path" : "current") : "idle",
        note: i === 1 ? "A · MIN" : i === 2 ? "B · MIN" : undefined,
      })),
      lines: edges.map(([from, to]) => ({
        from,
        to,
        lit: active.includes(from) && active.includes(to),
      })),
    };
  }
  return [
    frame(
      "The ghost is MAX and Pac-Man is MIN. Each leaf shows a possible outcome. Higher scores favor the ghost.",
      0,
    ),
    frame(
      "On branch A, Pac-Man chooses the lower of 3 and 7. The ghost can guarantee 3.",
      1,
    ),
    frame(
      "On branch B, Pac-Man chooses the lower of 5 and 9. The ghost can guarantee 5.",
      2,
    ),
    frame(
      "At the root, the ghost compares its guaranteed scores of 3 and 5.",
      3,
    ),
    frame(
      "The ghost chooses B and secures 5. A score of 9 would require Pac-Man to pass up the move that is better for him.",
      4,
    ),
  ];
}
const junction = makeGraph(
  [".#...", ".....", "#...#", "..#.."],
  "Frightened junction",
);
function randomFrames(seed: number, count: number): CardFrame[] {
  const rng = new Rng(seed),
    history = [7];
  let at = 7,
    prev = 7;
  function frame(
    caption: string,
    choices: number[] = [],
    pick = -1,
  ): CardFrame {
    return {
      caption,
      marks: mesh(junction, (n) =>
        junction.open?.[n]
          ? {
              actor: n === at ? "ghost" : undefined,
              label: n === at ? "" : String(n),
              tone:
                n === pick
                  ? "pick"
                  : n === at
                    ? "current"
                    : choices.includes(n)
                      ? "done"
                      : history.includes(n)
                        ? "seen"
                        : "idle",
            }
          : {},
      ),
      readout: "History   " + join(history),
    };
  }
  const frames = [
    frame(
      "The ghost starts at a junction. Dark gray cells are walls that block movement.",
    ),
  ];
  for (let i = 0; i < count; i++) {
    const next = frightened(junction, at, prev, rng, (e) =>
      frames.push(
        frame(
          `The legal destinations are ${e.items!.join(", ")}. The random draw selects cell ${e.node}.`,
          e.items,
          e.node,
        ),
      ),
    );
    prev = at;
    at = next;
    history.push(at);
    frames.push(
      frame(`Move the ghost to cell ${at} and add it to the movement history.`),
    );
  }
  return frames;
}
const collisionGrid = makeGraph(["..#..", ".....", ".#..."], "Collision room");
export function collisionFrames(moves: Move[]): CardFrame[] {
  let at = 5,
    hasFood = true,
    hit = false;
  function frame(caption: string, target = -1): CardFrame {
    return {
      caption,
      marks: mesh(
        collisionGrid,
        (n) => ({
          label: n === at && hit ? "×" : "",
          actor:
            n === at && !hit
              ? "pac"
              : n === 8
                ? "ghost"
                : n === 6 && hasFood
                  ? "food"
                  : undefined,
          tone:
            n === target
              ? "pick"
              : n === at
                ? "current"
                : collisionGrid.open?.[n]
                  ? "idle"
                  : "blocked",
        }),
        55,
      ),
      readout:
        "Score   " + (hasFood ? 0 : 10) + (hit ? "   ·   Ghost contact" : ""),
    };
  }
  const frames = [
    frame(
      "Pac-Man starts on the left. Choose a direction or play the recorded moves.",
    ),
  ];
  for (const move of moves) {
    if (hit) break;
    const [dx, dy] = { "↑": [0, -1], "←": [-1, 0], "↓": [0, 1], "→": [1, 0] }[
      move
    ];
    const x = (at % 5) + dx,
      y = Math.floor(at / 5) + dy,
      next = x < 0 || x >= 5 || y < 0 || y >= 3 ? -1 : y * 5 + x;
    frames.push(
      frame(
        next < 0
          ? `Try moving ${move}. Check whether the move crosses the board boundary.`
          : `Try moving ${move}. Check cell ${next} before moving.`,
        next,
      ),
    );
    if (!collisionGrid.edges[at].includes(next)) {
      frames.push(frame(`Move blocked. Pac-Man stays in cell ${at}.`));
      continue;
    }
    hit = contact(at, next, 8, 8);
    at = next;
    const collected = at === 6 && hasFood;
    if (collected) hasFood = false;
    frames.push(
      frame(
        hit
          ? "Pac-Man and the ghost share a cell. They collide."
          : collected
            ? "Pac-Man collects the pellet and earns 10 points."
            : "The cell is clear. Pac-Man moves into it.",
      ),
    );
  }
  return frames;
}
function hashFrames(score: number): CardFrame[] {
  const state = (s: number) => ({
    ghosts: [2, 8],
    level: 1,
    pacman: 5,
    pellets: [4, 7],
    score: s,
  });
  const original = state(0),
    updated = state(score),
    oldHash = hash(original);
  const events: Step[] = [],
    newHash = hash(updated, (e) => events.push(e));
  const serialized = JSON.stringify(updated);
  const frame = (
    caption: string,
    stage: number,
    code: string,
    value: string,
  ): CardFrame => ({
    caption,
    code,
    marks: ["State", "UTF-8", "FNV-1a", "Hash"].map((label, n) => ({
      id: n,
      x: 72 + n * 132,
      y: 103,
      label,
      tone: n === stage ? "current" : n < stage ? "done" : "idle",
      shape: "tile",
      size: 76,
    })),
    lines: [0, 1, 2].map((n) => ({ from: n, to: n + 1 })),
    readout: "Original   " + oldHash + "     |     Current   " + value,
  });
  const frames = [
    frame(
      "Save the fingerprint of the original game state for comparison.",
      0,
      JSON.stringify(original),
      oldHash,
    ),
    frame(
      "Sort the keys and serialize the updated state. Encode that text as UTF-8 bytes.",
      1,
      serialized,
      "…",
    ),
  ];
  for (const i of [0, Math.floor(events.length / 2) - 1, events.length - 1]) {
    const e = events[i],
      value = e.text.split(" → ")[1];
    frames.push(
      frame(
        `Byte ${i + 1} of ${events.length} has value ${e.value}. XOR it into the running hash, multiply by the FNV prime and keep the low 32 bits.`,
        2,
        serialized,
        value,
      ),
    );
  }
  frames.push(
    frame(
      score === 0
        ? "The fingerprints match. Change the score to compare a different state."
        : "Changing the score changed the fingerprint. Different states can sometimes produce the same hash.",
      3,
      serialized,
      newHash,
    ),
  );
  return frames;
}
export function cardFrames(
  id: LessonId,
  seed: number,
  score = 10,
  moves: Move[] = exampleMoves,
  randomCount = 3,
): CardFrame[] {
  switch (id) {
    case "bfs":
    case "dijkstra":
    case "astar":
      return searchFrames(id);
    case "dfs":
      return dfsFrames(seed);
    case "greedy":
      return greedyFrames();
    case "minimax":
      return minimaxFrames();
    case "random":
      return randomFrames(seed, randomCount);
    case "shuffle":
      return shuffleFrames(seed);
    case "collision":
      return collisionFrames(moves);
    case "hash":
      return hashFrames(score);
  }
}
