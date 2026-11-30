import { type Graph, type Planner, Rng, distances, hash } from "./graph";
import { search } from "./search";
import { frightened, tactical, contact, hint } from "./behaviors";
export type Phase =
  | "ready"
  | "playing"
  | "paused"
  | "life reset"
  | "level complete"
  | "game over"
  | "won";
type Mode =
  | "chase"
  | "scatter"
  | "frightened"
  | "waiting"
  | "leaving"
  | "returning"
  | "respawn";
const releaseSpacing = [55, 50, 45, 40, 35];
const respawnTicks = 120;
const active = (mode: Mode) =>
  mode === "chase" || mode === "scatter" || mode === "frightened";
export type Actor = {
  at: number;
  to: number;
  progress: number;
  prev: number;
  dx: number;
  dy: number;
};
type Ghost = Actor & {
  id: number;
  mode: Mode;
  wake: number;
  capturedWave: number;
  route: number[];
  target: number;
};
export type LevelData = {
  g: Graph;
  spawn: number;
  house: number;
  pen?: {
    gate: number;
    exit: number;
    terrain: Graph;
    returning: Graph;
    leaving: Graph;
    stationary: Graph;
  };
  starts: number[];
  power: Set<number>;
  pellets: Set<number>;
};
const actor = (at: number): Actor => ({
  at,
  to: at,
  progress: 0,
  prev: at,
  dx: 0,
  dy: 0,
});
export class Game {
  phase: Phase = "ready";
  level = 1;
  score = 0;
  lives = 3;
  tick = 0;
  roundTime = 0;
  fright = 0;
  powerWave = 0;
  combo = 0;
  wait = 0;
  planner: Planner = "bfs";
  minimax = false;
  greedy = false;
  world: LevelData;
  player: Actor;
  ghosts: Ghost[] = [];
  input = [0, 0];
  rng: Rng;
  foodHint = -1;
  visited: number[] = [];
  inspect = false;
  constructor(
    public seed: number,
    private loadLevel: (level: number, seed: number) => LevelData,
  ) {
    this.world = loadLevel(1, seed);
    this.player = actor(this.world.spawn);
    this.rng = new Rng(seed ^ 0xbada);
    this.resetActors();
  }
  resetActors() {
    this.player = actor(this.world.spawn);
    this.ghosts = this.world.starts.map((at, id) => ({
      ...actor(at),
      id,
      mode: this.world.pen ? "waiting" : "scatter",
      wake: this.tick + 1 + id * releaseSpacing[this.level - 1],
      capturedWave: -1,
      route: [],
      target: at,
    }));
    this.input = [0, 0];
    this.fright = 0;
    this.powerWave = 0;
    this.combo = 0;
    this.roundTime = 0;
    this.visited = [];
    this.refreshHint();
  }
  refreshHint() {
    this.foodHint = this.greedy
      ? hint(this.world.g, this.player.at, [
          ...this.world.pellets,
          ...this.world.power,
        ])
      : -1;
  }
  setPlanner(p: Planner) {
    this.planner = p;
    for (const ghost of this.ghosts) ghost.route = [];
  }
  advance() {
    if (this.phase !== "level complete") return;
    this.level++;
    this.world = this.loadLevel(this.level, (this.seed + this.level - 1) >>> 0);
    this.resetActors();
    this.phase = "ready";
  }
  play() {
    if (this.phase === "ready" || this.phase === "paused")
      this.phase = "playing";
  }
  pause() {
    if (this.phase === "playing") this.phase = "paused";
  }
  turn(dx: number, dy: number) {
    this.input = [dx, dy];
  }
  direction(at: number, dx: number, dy: number) {
    const g = this.world.g;
    return (
      g.edges[at].find((v) => {
        const y = Math.floor(v / g.size) - Math.floor(at / g.size);
        let x = (v % g.size) - (at % g.size);
        if (Math.abs(x) > 1) x = -Math.sign(x);
        return x === dx && y === dy;
      }) ?? at
    );
  }
  move(a: Actor, speed: number, next: () => number) {
    if (a.at === a.to) {
      a.to = next();
      if (a.to === a.at) return false;
    }
    a.progress += Math.round(speed * 100);
    if (a.progress >= 6000) {
      a.progress -= 6000;
      a.prev = a.at;
      a.at = a.to;
      return true;
    }
    return false;
  }
  navigation(ghost: Ghost) {
    const { g, pen } = this.world;
    if (!pen) return g;
    if (ghost.mode === "returning") return pen.returning;
    if (ghost.mode === "leaving") return pen.leaving;
    if (ghost.mode === "waiting" || ghost.mode === "respawn")
      return pen.stationary;
    return g;
  }
  target(ghost: Ghost) {
    const { house, pen, starts, g } = this.world;
    if (ghost.mode === "returning") return pen ? starts[ghost.id] : house;
    if (ghost.mode === "leaving" && pen) return pen.exit;
    if (ghost.mode === "waiting" || ghost.mode === "respawn") return ghost.at;
    if (ghost.mode === "frightened") return ghost.to;
    const n = this.player.at,
      s = g.size,
      dist = distances(g, ghost.at);
    let x = n % s,
      y = Math.floor(n / s);
    if (ghost.mode === "scatter" || (ghost.id === 3 && dist[n] <= 8)) {
      x = ghost.id % 2 ? s - 2 : 1;
      y = ghost.id < 2 ? 1 : g.rows - 2;
    } else if (ghost.id === 1) {
      x += 4 * this.player.dx;
      y += 4 * this.player.dy;
    } else if (ghost.id === 2) {
      const red = this.ghosts[0].at;
      x = 2 * (x + 2 * this.player.dx) - (red % s);
      y = 2 * (y + 2 * this.player.dy) - Math.floor(red / s);
    }
    let best = ghost.at,
      closest = Infinity;
    for (let i = 0; i < dist.length; i++) {
      if (dist[i] < 0) continue;
      const d = Math.abs((i % s) - x) + Math.abs(Math.floor(i / s) - y);
      if (d < closest) {
        closest = d;
        best = i;
      }
    }
    return best;
  }
  choose(ghost: Ghost) {
    const g = this.navigation(ghost);
    if (ghost.mode === "respawn" || ghost.mode === "waiting") return ghost.at;
    if (ghost.mode === "frightened")
      return frightened(g, ghost.at, ghost.prev, this.rng);
    const goal = this.target(ghost);
    if (
      goal !== ghost.target ||
      !ghost.route.length ||
      !g.edges[ghost.at].includes(ghost.route[0])
    ) {
      ghost.target = goal;
      if (this.inspect && ghost.id === 0) this.visited = [];
      ghost.route = search(
        g,
        ghost.at,
        goal,
        this.planner,
        this.inspect && ghost.id === 0
          ? (e) => {
              if (e.kind === "expand") this.visited.push(e.node!);
            }
          : undefined,
      ).path.slice(1);
    }
    const base = ghost.route.shift() ?? ghost.at;
    if (
      this.minimax &&
      ghost.id === 0 &&
      ghost.mode === "chase" &&
      g.edges[ghost.at].length >= 3
    ) {
      const next = tactical(g, ghost.at, this.player.at, base);
      if (next !== base) ghost.route = [];
      return next;
    }
    return base;
  }
  private setMode(ghost: Ghost, mode: Mode) {
    if (mode === ghost.mode) return;
    ghost.mode = mode;
    ghost.route = [];
    ghost.target = ghost.at;
    if (ghost.id === 0) this.visited = [];
  }
  private scheduledMode(ghost: Ghost): Mode {
    if (this.fright && ghost.capturedWave !== this.powerWave)
      return "frightened";
    return this.roundTime % (27 * 60) < 7 * 60 ? "scatter" : "chase";
  }
  step() {
    if (this.phase === "life reset") {
      if (--this.wait <= 0) {
        this.resetActors();
        this.phase = "ready";
      }
      return;
    }
    if (this.phase !== "playing") return;
    this.tick++;
    this.roundTime++;
    if (this.fright > 0) this.fright--;
    const p = this.player,
      old = p.at;
    const moved = this.move(p, [5, 5, 5.1, 5.1, 5.2][this.level - 1], () => {
      const turn = this.direction(p.at, this.input[0], this.input[1]);
      if (turn !== p.at) {
        [p.dx, p.dy] = this.input;
        return turn;
      }
      return this.direction(p.at, p.dx, p.dy);
    });
    if (this.world.pellets.delete(p.at)) this.score += 10;
    if (this.world.power.delete(p.at)) {
      this.score += 50;
      this.fright = (9 - this.level) * 60;
      this.powerWave++;
      this.combo = 0;
    }
    if (moved) this.refreshHint();
    let damage = false;
    for (const ghost of this.ghosts) {
      if (active(ghost.mode)) this.setMode(ghost, this.scheduledMode(ghost));
      if (
        (ghost.mode === "waiting" || ghost.mode === "respawn") &&
        ghost.wake <= this.tick
      )
        this.setMode(
          ghost,
          this.world.pen ? "leaving" : this.scheduledMode(ghost),
        );
      const before = ghost.at;
      this.move(
        ghost,
        ghost.mode === "returning"
          ? 9
          : ghost.mode === "frightened"
            ? 2.3
            : [3.3, 3.6, 3.8, 4, 4.2][this.level - 1],
        () => this.choose(ghost),
      );
      const crossing =
        p.at !== p.to &&
        ghost.at === p.to &&
        ghost.to === p.at &&
        p.progress + ghost.progress >= 6000;
      if (
        active(ghost.mode) &&
        (crossing || contact(old, p.at, before, ghost.at))
      ) {
        if (ghost.mode === "frightened") {
          this.score += 200 * 2 ** Math.min(3, this.combo++);
          ghost.capturedWave = this.powerWave;
          this.setMode(ghost, "returning");
        } else damage = true;
      }
      if (
        ghost.mode === "returning" &&
        ghost.at === ghost.to &&
        ghost.at === this.target(ghost)
      ) {
        this.setMode(ghost, "respawn");
        ghost.wake = this.tick + respawnTicks;
      } else if (
        ghost.mode === "leaving" &&
        ghost.at === this.world.pen?.exit
      ) {
        this.setMode(ghost, this.scheduledMode(ghost));
      }
    }
    if (damage) {
      this.lives--;
      this.wait = 45;
      this.phase = this.lives ? "life reset" : "game over";
    }
    if (this.lives && this.world.pellets.size + this.world.power.size === 0)
      this.phase = this.level === 5 ? "won" : "level complete";
  }
  fingerprint() {
    return hash({
      version: 2,
      seed: this.seed,
      tick: this.tick,
      phase: this.phase,
      roundTime: this.roundTime,
      wait: this.wait,
      combo: this.combo,
      level: this.level,
      score: this.score,
      lives: this.lives,
      graph: this.world.g,
      pen: this.world.pen?.terrain,
      player: this.player,
      input: this.input,
      ghosts: [...this.ghosts].sort((a, b) => a.id - b.id),
      fright: this.fright,
      powerWave: this.powerWave,
      rng: this.rng.state,
      pellets: [...this.world.pellets].sort((a, b) => a - b),
      power: [...this.world.power].sort((a, b) => a - b),
      planner: this.planner,
      minimax: this.minimax,
    });
  }
}
