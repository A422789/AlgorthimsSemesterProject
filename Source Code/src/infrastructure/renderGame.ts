import type { Game, Actor } from "../domain/game";
import type { Graph } from "../domain/graph";
type Background = {
  layer: HTMLCanvasElement;
  world: Game["world"];
  remaining: number;
};
const backgrounds = new WeakMap<HTMLCanvasElement, Background>();
export const colors = ["#ff364c", "#ff9edb", "#39e5f1", "#ffad4f"];

function drawWalls(ctx: CanvasRenderingContext2D, g: Graph, tile: number) {
  const inward = [
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 0],
  ] as const;
  type Edge = { from: number; to: number; direction: number };
  const stride = g.size + 1;
  const outgoing = new Map<number, Edge[]>();
  const pending = new Set<Edge>();
  const wall = (x: number, y: number) =>
    x >= 0 && x < g.size && y >= 0 && y < g.rows && !g.open?.[y * g.size + x];
  const add = (from: number, to: number, direction: number) => {
    const edge = { from, to, direction };
    const edges = outgoing.get(from) ?? [];
    edges.push(edge);
    outgoing.set(from, edges);
    pending.add(edge);
  };
  for (let y = 0; y < g.rows; y++) {
    for (let x = 0; x < g.size; x++) {
      if (!wall(x, y)) continue;
      const corner = y * stride + x;
      if (!wall(x, y - 1)) add(corner, corner + 1, 0);
      if (!wall(x + 1, y)) add(corner + 1, corner + stride + 1, 1);
      if (!wall(x, y + 1)) add(corner + stride + 1, corner + stride, 2);
      if (!wall(x - 1, y)) add(corner + stride, corner, 3);
    }
  }
  const onBorder = ({ from }: Edge, inset: number) => {
    const x = from % stride;
    const y = Math.floor(from / stride);
    return (
      x === inset || x === g.size - inset || y === inset || y === g.rows - inset
    );
  };
  function outline(edges: Edge[], inset: number) {
    const corners: [number, number][] = [];
    for (const [i, next] of edges.entries()) {
      const prev = edges[(i + edges.length - 1) % edges.length];
      if (prev.direction === next.direction) continue;
      const [ax, ay] = inward[prev.direction];
      const [bx, by] = inward[next.direction];
      corners.push([
        ((next.from % stride) + (ax + bx) * inset) * tile,
        (Math.floor(next.from / stride) + (ay + by) * inset) * tile,
      ]);
    }
    if (corners.length < 3) return;
    const [x, y] = corners[0];
    const [u, v] = corners[corners.length - 1];
    ctx.moveTo((x + u) / 2, (y + v) / 2);
    for (const [i, point] of corners.entries())
      ctx.arcTo(...point, ...corners[(i + 1) % corners.length], tile * 0.24);
    ctx.closePath();
  }
  ctx.beginPath();
  for (const first of pending) {
    const edges: Edge[] = [];
    let edge = first;
    do {
      pending.delete(edge);
      edges.push(edge);
      const turns = outgoing.get(edge.to)!;
      // At a diagonal contact, keep the wall on the right of the contour.
      edge =
        turns.find((next) => next.direction === (edge.direction + 1) % 4) ??
        turns[0];
    } while (edge !== first);
    // Draw the frame from its corridor side so both lines fit inside the board.
    if (edges.every((edge) => onBorder(edge, 0))) continue;
    outline(edges, 0.17);
    if (edges.every((edge) => onBorder(edge, 1))) outline(edges, 0.48);
  }
  ctx.strokeStyle = "#384dff";
  ctx.lineWidth = Math.max(1, tile * 0.105);
  ctx.stroke();
}

function drawGhost(
  ctx: CanvasRenderingContext2D,
  game: Game,
  ghost: Game["ghosts"][number],
  tile: number,
) {
  const size = game.world.g.size;
  const resting = ghost.mode === "waiting" || ghost.mode === "respawn";
  const r = tile * (resting ? 0.47 : 0.55);
  const frightened = ghost.mode === "frightened";
  const flash = frightened && game.fright < 120 && game.fright % 24 < 12;
  const from = ghost.at === ghost.to ? ghost.prev : ghost.at;
  const dx = resting ? 0 : Math.sign((ghost.to % size) - (from % size));
  const dy = resting
    ? 0
    : Math.sign(Math.floor(ghost.to / size) - Math.floor(from / size));
  if (ghost.mode !== "returning") {
    const step = Math.floor(game.tick / 7) % 2;
    ctx.fillStyle = frightened
      ? flash
        ? "#fff2e9"
        : "#2c33df"
      : colors[ghost.id];
    ctx.beginPath();
    ctx.arc(0, -r * 0.03, r, Math.PI, 2 * Math.PI);
    ctx.lineTo(r, r * 0.83);
    for (let i = 0; i < 3; i++) {
      const x = r * (1 - (i * 2) / 3);
      ctx.quadraticCurveTo(
        x - r * 0.23,
        r * (0.58 + 0.36 * ((step + i) % 2)),
        x - r / 3,
        r * 0.91,
      );
      ctx.lineTo(x - (r * 2) / 3, r * 0.79);
    }
    ctx.closePath();
    ctx.fill();
  }

  if (frightened) {
    ctx.fillStyle = flash ? "#ed4054" : "#ffd2bf";
    for (const eye of [-0.44, 0.24])
      ctx.fillRect(eye * r, -0.22 * r, 0.2 * r, 0.23 * r);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = r * 0.11;
    ctx.beginPath();
    ctx.moveTo(-0.57 * r, 0.38 * r);
    for (let i = 1; i <= 6; i++)
      ctx.lineTo((-0.57 + i * 0.19) * r, (i % 2 ? 0.22 : 0.38) * r);
    ctx.stroke();
  } else {
    for (const side of [-1, 1]) {
      const x = (side * 0.35 + dx * 0.19) * r;
      const y = (-0.18 + dy * 0.19) * r;
      ctx.fillStyle = "#fff8ee";
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.29, r * 0.36, 0, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = "#162bb5";
      ctx.beginPath();
      ctx.roundRect(
        x + (dx * 0.14 - 0.12) * r,
        y + (dy * 0.16 - 0.15) * r,
        r * 0.24,
        r * 0.3,
        r * 0.05,
      );
      ctx.fill();
    }
  }
}
export function drawGame(
  canvas: HTMLCanvasElement,
  game: Game,
  paths: boolean,
  visited: boolean,
) {
  const { world: w, player: p } = game,
    g = w.g,
    width = canvas.clientWidth,
    scale = Math.min(2, devicePixelRatio || 1);
  const pixels = Math.round(width * scale);
  if (pixels <= 0) return;
  if (canvas.width !== pixels || canvas.height !== pixels) {
    canvas.width = pixels;
    canvas.height = pixels;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const t = canvas.width / g.size;
  const point = (n: number): [number, number] => [
    ((n % g.size) + 0.5) * t,
    (Math.floor(n / g.size) + 0.5) * t,
  ];
  const remaining = w.pellets.size + w.power.size;
  const cached = backgrounds.get(canvas);
  if (
    cached &&
    cached.world === w &&
    cached.remaining === remaining &&
    cached.layer.width === canvas.width
  ) {
    ctx.drawImage(cached.layer, 0, 0);
  } else {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawWalls(ctx, w.pen?.terrain ?? g, t);
    if (w.pen) {
      const [x, y] = point(w.pen.gate);
      ctx.fillStyle = "#ffc1df";
      ctx.fillRect(x - t * 0.69, y - t * 0.085, t * 1.38, t * 0.17);
    }
    ctx.fillStyle = "#ffd4bb";
    for (const n of w.pellets) {
      const [x, y] = point(n);
      ctx.fillRect(x - t * 0.09, y - t * 0.09, t * 0.18, t * 0.18);
    }
    ctx.beginPath();
    for (const n of w.power) {
      const [x, y] = point(n);
      ctx.moveTo(x + t * 0.25, y);
      ctx.arc(x, y, t * 0.25, 0, 2 * Math.PI);
    }
    ctx.fill();
    const layer = cached?.layer ?? document.createElement("canvas");
    layer.width = canvas.width;
    layer.height = canvas.height;
    layer.getContext("2d")?.drawImage(canvas, 0, 0);
    backgrounds.set(canvas, { layer, world: w, remaining });
  }
  if (visited) {
    ctx.fillStyle = "#a457f434";
    for (const i of game.visited) {
      const [x, y] = point(i);
      ctx.fillRect(x - t / 2, y - t / 2, t, t);
    }
  }
  if (paths) {
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = Math.max(1, t * 0.065);
    for (const ghost of game.ghosts) {
      if (ghost.mode === "waiting" || ghost.mode === "respawn") continue;
      const goal =
        ghost.mode === "chase" || ghost.mode === "scatter"
          ? ghost.target
          : game.target(ghost);
      if (goal === ghost.at && ghost.to === ghost.at) continue;
      const [x, y] = point(goal);
      ctx.strokeStyle = colors[ghost.id];
      ctx.beginPath();
      ctx.moveTo(...location(ghost));
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.strokeRect(x - t * 0.16, y - t * 0.16, t * 0.32, t * 0.32);
    }
    ctx.restore();
  }
  if (game.greedy && game.foodHint >= 0) {
    const [x, y] = point(game.foodHint);
    ctx.strokeStyle = "#79e4af";
    ctx.lineWidth = t * 0.09;
    ctx.strokeRect(x - t * 0.37, y - t * 0.37, t * 0.74, t * 0.74);
  }
  function location(a: Actor): [number, number] {
    const [x, y] = point(a.at),
      [u, v] = point(a.to);
    return [
      Math.abs(x - u) > t * 1.1 ? x : x + ((u - x) * a.progress) / 6000,
      y + ((v - y) * a.progress) / 6000,
    ];
  }
  const [x, y] = location(p);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(p.dy, p.dx));
  const mouth =
    p.at === p.to ? 0.2 : 0.06 + 0.51 * Math.abs(Math.sin(game.tick * 0.24));
  ctx.fillStyle = "#ffde24";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, t * 0.51, mouth, 2 * Math.PI - mouth);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  for (const ghost of game.ghosts) {
    ctx.save();
    ctx.translate(...location(ghost));
    drawGhost(ctx, game, ghost, t);
    ctx.restore();
  }
}
