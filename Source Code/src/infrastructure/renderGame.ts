import type { Game, Actor } from "../domain/game";
type Background = {
  layer: HTMLCanvasElement;
  world: Game["world"];
  remaining: number;
};
const backgrounds = new WeakMap<HTMLCanvasElement, Background>();
export const colors = ["#fc7f8e", "#ed8edc", "#00f7ff", "#ff9b51"];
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
  if (canvas.width !== Math.round(width * scale)) {
    canvas.width = Math.round(width * scale);
    canvas.height = canvas.width;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const t = canvas.width / g.size;
  ctx.fillStyle = "#070910";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const point = (n: number) => [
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
    function circle(x: number, y: number, r: number, c: string) {
      ctx!.beginPath();
      ctx!.arc(x, y, r, 0, 2 * Math.PI);
      ctx!.fillStyle = c;
      ctx!.fill();
    }
    for (let i = 0; i < g.edges.length; i++) {
      const [x, y] = point(i);
      if (!g.open?.[i]) {
        ctx.fillStyle = "#1d1932";
        ctx.fillRect(x - t / 2, y - t / 2, t + 0.3, t + 0.3);
        ctx.strokeStyle = "#7353aa";
        ctx.lineWidth = Math.max(1, t * 0.055);
        for (const [dx, dy] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          const nx = (i % g.size) + dx,
            ny = Math.floor(i / g.size) + dy;
          if (
            nx < 0 ||
            nx >= g.size ||
            ny < 0 ||
            ny >= g.rows ||
            !g.open?.[ny * g.size + nx]
          )
            continue;
          ctx.beginPath();
          ctx.moveTo(x + ((dx - dy) * t) / 2, y + ((dy - dx) * t) / 2);
          ctx.lineTo(x + ((dx + dy) * t) / 2, y + ((dy + dx) * t) / 2);
          ctx.stroke();
        }
      }
      if (w.pellets.has(i)) circle(x, y, t * 0.078, "#a6b3cc");
      if (w.power.has(i)) {
        circle(x, y, t * 0.22, "#ffd116");
        circle(x, y, t * 0.09, "#fff4b5");
      }
    }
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
  if (paths)
    for (const ghost of game.ghosts) {
      ctx.beginPath();
      ctx.strokeStyle = colors[ghost.id];
      ctx.lineWidth = t * 0.09;
      const route =
        ghost.at === ghost.to
          ? [ghost.at, ...ghost.route]
          : [ghost.at, ghost.to, ...ghost.route];
      for (const [j, n] of route.entries()) {
        const [x, y] = point(n);
        if (j === 0 || Math.abs((n % g.size) - (route[j - 1] % g.size)) > 1)
          ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  if (game.greedy && game.foodHint >= 0) {
    const [x, y] = point(game.foodHint);
    ctx.strokeStyle = "#79e4af";
    ctx.lineWidth = t * 0.09;
    ctx.strokeRect(x - t * 0.37, y - t * 0.37, t * 0.74, t * 0.74);
  }
  function location(a: Actor) {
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
  ctx.fillStyle = "#ffd116";
  ctx.beginPath();
  ctx.moveTo(t * 0.42, 0);
  ctx.lineTo(-t * 0.32, t * 0.35);
  ctx.lineTo(-t * 0.16, 0);
  ctx.lineTo(-t * 0.32, -t * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  for (const ghost of game.ghosts) {
    const [x, y] = location(ghost),
      r = t * 0.38;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle =
      ghost.mode === "frightened"
        ? "#a77cfb"
        : ghost.mode === "returning" || ghost.mode === "respawn"
          ? "#677388"
          : colors[ghost.id];
    ctx.beginPath();
    ctx.roundRect(-r, -r, 2 * r, 2 * r, [r, r, r * 0.25, r * 0.25]);
    ctx.fill();
    ctx.fillStyle = "#0a0c17";
    ctx.font = "bold " + Math.max(9, t * 0.48) + "px monospace";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(
      ghost.mode === "frightened"
        ? "!"
        : ghost.mode === "returning"
          ? "↩"
          : String(ghost.id + 1),
      0,
      1,
    );
    ctx.restore();
  }
}
