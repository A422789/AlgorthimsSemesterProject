import { describe, expect, it } from "vitest";
import { Game, type LevelData } from "../../src/domain/game";
import { makeGraph } from "../../src/domain/graph";
import { levelData } from "../../src/config/levels";

const rows = ["#######", "#.....#", "#.###.#", "#.....#", "#######"];
function session(
  starts: number[] = [],
  pellets = [26],
  power: number[] = [],
): Game {
  function fixture(): LevelData {
    return {
      g: makeGraph(rows, "Acceptance loop"),
      spawn: 8,
      house: 10,
      starts,
      pellets: new Set(pellets),
      power: new Set(power),
    };
  }
  return new Game(17, fixture);
}
function ticks(game: Game, amount: number) {
  for (let i = 0; i < amount; i++) game.step();
}

describe("fixed-tick lifecycle, legal input and pickup rules", () => {
  it("starts with valid training spawns, score zero, three lives and default baseline options", () => {
    const game = new Game(71584, levelData);
    expect(game).toMatchObject({
      level: 1,
      score: 0,
      lives: 3,
      phase: "ready",
      tick: 0,
      planner: "bfs",
      minimax: false,
      greedy: false,
    });
    expect(game.ghosts).toHaveLength(4);
    expect(game.world.g.edges[game.player.at].length).toBeGreaterThan(0);
    game.step();
    expect(game.tick).toBe(0);
    game.play();
    game.step();
    expect(game.phase).toBe("playing");
    expect(game.tick).toBe(1);
  });

  it("rejects a wall, keeps the queued turn and commits it at the next legal junction", () => {
    const game = session();
    game.play();
    game.turn(0, -1);
    ticks(game, 18);
    expect(game.player.at).toBe(8);
    game.turn(1, 0);
    ticks(game, 12);
    expect(game.player.at).toBe(9);
    game.turn(0, 1);
    ticks(game, 48);
    // A downward turn at 9 is blocked. It first becomes legal at 12.
    expect(game.player.at).toBe(19);
    expect([game.player.dx, game.player.dy]).toEqual([0, 1]);
  });

  it("rejects horizontal wraparound even on Classic", () => {
    const game = new Game(15, levelData);
    game.phase = "level complete";
    game.advance();
    expect(game.world.g.size).toBe(23);
    expect(game.ghosts).toHaveLength(4);
    const west = 23 * 11 + 1,
      east = 23 * 11 + 21;
    expect(game.direction(west, -1, 0)).toBe(west);
    expect(game.direction(east, 1, 0)).toBe(east);
    expect(game.world.g.tunnel).toBe(false);
  });

  it("collects a regular pellet once while preserving score on subsequent ticks", () => {
    const game = session([], [9, 26]);
    game.play();
    game.turn(1, 0);
    ticks(game, 12);
    expect(game.score).toBe(10);
    expect([...game.world.pellets]).toEqual([26]);
    ticks(game, 3);
    expect(game.score).toBe(10);
  });

  it("freezes all motion, frightened ticks, RNG and score during pause", () => {
    const game = session([24], [26], [8]);
    game.play();
    game.step();
    expect(game.fright).toBe(480);
    expect(game.ghosts[0].mode).toBe("frightened");
    game.pause();
    const snapshot = game.fingerprint();
    ticks(game, 90);
    expect(game.fingerprint()).toBe(snapshot);
    game.play();
    game.step();
    expect(game.fright).toBe(479);
  });

  it("restarts from the same seed with a fresh snapshot and progression state", () => {
    const a = new Game(316, levelData),
      b = new Game(316, levelData);
    expect(a.fingerprint()).toBe(b.fingerprint());
    a.play();
    a.turn(-1, 0);
    ticks(a, 20);
    expect(a.fingerprint()).not.toBe(b.fingerprint());
    expect(new Game(316, levelData).fingerprint()).toBe(b.fingerprint());
  });
});

describe("ghost modes, contact precedence and progression", () => {
  it("charges at most one life for multiple normal contacts and preserves the cleared pickups", () => {
    const game = session([8, 8], [8, 26]);
    game.play();
    game.step();
    expect(game).toMatchObject({ phase: "life reset", lives: 2, score: 10 });
    ticks(game, 45);
    expect(game).toMatchObject({ phase: "ready", lives: 2, score: 10 });
    expect([...game.world.pellets]).toEqual([26]);
  });

  it("activates power before same-tick contact and caps the four-ghost chain at 1600", () => {
    const game = session([8, 8, 8, 8], [26], [8]);
    game.play();
    game.step();
    expect(game).toMatchObject({
      lives: 3,
      score: 3050,
      combo: 4,
      fright: 480,
    });
    expect(game.ghosts.map((g) => g.mode)).toEqual(Array(4).fill("returning"));
    game.step();
    expect(game.score).toBe(3050);
  });

  it("refreshes power duration and clears a previous capture combo on a second pickup", () => {
    const game = session([], [26], [8, 9]);
    game.play();
    game.step();
    game.combo = 2;
    game.turn(1, 0);
    ticks(game, 12);
    expect(game).toMatchObject({ score: 100, combo: 0, fright: 480 });
  });

  it("holds a two-second respawn and recovers the scheduled mode", () => {
    const game = session([10]);
    game.play();
    game.ghosts[0].mode = "returning";
    game.step();
    expect(game.ghosts[0].mode).toBe("respawn");
    ticks(game, 119);
    expect(game.ghosts[0].mode).toBe("respawn");
    game.step();
    expect(game.ghosts[0].mode).toBe("scatter");
    expect(game.lives).toBe(3);
  });

  it("recovers chase after frightened expiration and supports scatter-to-chase scheduling", () => {
    const game = session([24]);
    game.play();
    game.roundTime = 418;
    game.step();
    expect(game.ghosts[0].mode).toBe("scatter");
    game.step();
    expect(game.ghosts[0].mode).toBe("chase");
    game.fright = 2;
    game.step();
    expect(game.ghosts[0].mode).toBe("frightened");
    game.step();
    expect(game.ghosts[0].mode).toBe("chase");
  });

  it("detects an opposing-edge contact before either actor reaches the next tile", () => {
    const game = session([9]);
    game.play();
    Object.assign(game.player, { at: 8, to: 9, progress: 2750 });
    Object.assign(game.ghosts[0], { at: 9, to: 8, progress: 2530 });
    game.step();
    expect(game).toMatchObject({ phase: "life reset", lives: 2 });
  });

  it("prioritizes game over when the last pellet and the last life coincide", () => {
    const game = session([8], [8]);
    game.play();
    game.lives = 1;
    game.step();
    expect(game).toMatchObject({ phase: "game over", lives: 0, score: 10 });
    const final = game.fingerprint();
    ticks(game, 30);
    expect(game.fingerprint()).toBe(final);
  });

  it("clears exactly once, advances all five levels and produces a final victory", () => {
    const game = session([], [8]);
    for (let expected = 1; expected <= 5; expected++) {
      expect(game.level).toBe(expected);
      game.play();
      game.step();
      expect(game.phase).toBe(expected === 5 ? "won" : "level complete");
      const closed = game.fingerprint();
      ticks(game, 5);
      expect(game.fingerprint()).toBe(closed);
      game.advance();
    }
    expect(game).toMatchObject({ level: 5, lives: 3, score: 50, phase: "won" });
  });
});

describe("targeting, runtime toggles and canonical replay", () => {
  it("replans to a reachable target when a wall invalidates the goal and cached next move", () => {
    const game = session([10]);
    const ghost = game.ghosts[0];
    ghost.mode = "chase";
    expect(game.choose(ghost)).toBe(9);
    expect(ghost.target).toBe(8);
    ghost.route = [9, 8];
    game.world.g = makeGraph(
      ["#######", "###...#", "#.###.#", "#.....#", "#######"],
      "Blocked goal and next hop",
    );
    expect(game.choose(ghost)).toBe(11);
    expect(ghost.target).toBe(15);
    expect(ghost.route).not.toContain(9);
    expect(ghost.route).not.toContain(8);
  });

  it("uses four distinct CHASE targets for the same scene", () => {
    const g = makeGraph(
      Array(23).fill(".".repeat(23)),
      "Open targeting fixture",
    );
    const tile = (row: number, col: number) => row * 23 + col;
    const game = new Game(1, () => ({
      g,
      house: tile(11, 11),
      spawn: tile(8, 8),
      starts: [tile(3, 3), tile(5, 3), tile(3, 5), tile(8, 10)],
      pellets: new Set([tile(10, 10)]),
      power: new Set(),
    }));
    game.player.dx = 1;
    for (const ghost of game.ghosts) ghost.mode = "chase";
    expect(game.ghosts.map((ghost) => game.target(ghost))).toEqual([
      tile(8, 8),
      tile(8, 12),
      tile(13, 17),
      tile(21, 21),
    ]);
  });

  it("changes a planner while playing and paused without resetting an edge or consuming any food", () => {
    const game = session([24], [9, 26]);
    game.play();
    game.turn(1, 0);
    ticks(game, 3);
    const player = { ...game.player };
    const world = game.world;
    const tick = game.tick;
    for (const planner of ["dijkstra", "astar", "bfs"] as const) {
      game.setPlanner(planner);
      expect(game.planner).toBe(planner);
      expect(game.player).toEqual(player);
      expect(game.world).toBe(world);
      expect([...world.pellets]).toEqual([9, 26]);
      expect(game).toMatchObject({ level: 1, score: 0, lives: 3, tick });
      expect(game.ghosts[0].route).toEqual([]);
      game.pause();
    }
  });

  it("renders a hint without moving the player or changing the canonical world", () => {
    const game = session([], [9, 26]);
    const before = game.fingerprint();
    game.greedy = true;
    game.refreshHint();
    expect(game.foodHint).toBe(9);
    expect(game.fingerprint()).toBe(before);
    expect(game.minimax).toBe(false);
    game.minimax = true;
    game.greedy = false;
    game.refreshHint();
    expect(game.foodHint).toBe(-1);
    expect(game.minimax).toBe(true);
  });

  it("replays an identical tick-indexed input tape across independent sessions", () => {
    const a = new Game(2026, levelData),
      b = new Game(2026, levelData);
    for (const game of [a, b]) {
      game.play();
      game.turn(1, 0);
      ticks(game, 15);
      game.turn(0, -1);
      ticks(game, 22);
      game.setPlanner("astar");
      ticks(game, 13);
    }
    expect(a.fingerprint()).toBe(b.fingerprint());
  });

  it("canonically orders ghosts by identity and pellets by cell", () => {
    const game = new Game(37, levelData);
    const canonical = game.fingerprint();
    game.ghosts.reverse();
    game.world.pellets = new Set([...game.world.pellets].reverse());
    expect(game.fingerprint()).toBe(canonical);
    game.score = 17;
    expect(game.fingerprint()).not.toBe(canonical);
  });
});

describe("arcade ghost house", () => {
  it("staggers departures and freezes the release countdown during pause", () => {
    const game = new Game(17, levelData);
    expect(game.ghosts.map((ghost) => ghost.mode)).toEqual(
      Array(4).fill("waiting"),
    );
    game.play();
    game.step();
    expect(game.ghosts.map((ghost) => ghost.mode)).toEqual([
      "leaving",
      "waiting",
      "waiting",
      "waiting",
    ]);
    game.pause();
    const paused = game.fingerprint();
    ticks(game, 200);
    expect(game.fingerprint()).toBe(paused);
    game.play();
    ticks(game, 54);
    expect(game.ghosts[1].mode).toBe("waiting");
    game.step();
    expect(game.ghosts[1].mode).toBe("leaving");
    ticks(game, 220);
    expect(game.ghosts.every((ghost) => ghost.mode === "scatter")).toBe(true);
  });

  it.each(["bfs", "dijkstra", "astar"] as const)(
    "returns four captured ghosts through the gate with %s, then releases them independently",
    (planner) => {
      const game = new Game(17, levelData);
      const { pen, g, starts } = game.world;
      const { gate, exit } = pen!;
      const capture = g.edges[exit][0];
      expect(game.direction(exit, 0, 1)).toBe(exit);
      game.setPlanner(planner);
      game.play();
      Object.assign(game.player, { at: capture, to: capture });
      game.world.power.add(capture);
      for (const ghost of game.ghosts)
        Object.assign(ghost, { at: capture, to: capture, mode: "chase" });
      game.step();
      const score = game.score;
      expect(score).toBeGreaterThanOrEqual(3050);
      expect(game.ghosts.every((ghost) => ghost.mode === "returning")).toBe(
        true,
      );
      Object.assign(game.player, {
        at: game.world.spawn,
        to: game.world.spawn,
      });
      const inward = new Set();
      const outward = new Set();
      let pausedInside = false;
      for (let tick = 0; tick < 320; tick++) {
        const before = game.ghosts.map((ghost) => ghost.at);
        game.step();
        for (const ghost of game.ghosts) {
          const last = before[ghost.id];
          if (last !== ghost.at)
            expect(pen!.terrain.edges[last]).toContain(ghost.at);
          if (last === exit && ghost.at === gate) inward.add(ghost.id);
          if (last === gate && ghost.at === exit) outward.add(ghost.id);
          if (ghost.mode === "respawn") expect(ghost.at).toBe(starts[ghost.id]);
        }
        if (
          !pausedInside &&
          game.ghosts.every((ghost) => ghost.mode === "respawn")
        ) {
          pausedInside = true;
          const snapshot = game.fingerprint();
          game.pause();
          ticks(game, 140);
          game.play();
          expect(game.fingerprint()).toBe(snapshot);
        }
        if (outward.size === 4) break;
      }
      expect(pausedInside).toBe(true);
      expect(inward.size).toBe(4);
      expect(outward.size).toBe(4);
      expect(game.score).toBe(score);
      expect(game.lives).toBe(3);
      expect(game.fright).toBeGreaterThan(0);
      expect(game.ghosts.every((ghost) => ghost.mode === "scatter")).toBe(true);
      for (const ghost of game.ghosts)
        expect(game.navigation(ghost).edges[exit]).not.toContain(gate);
      game.world.power.add(game.player.at);
      game.step();
      expect(game.ghosts.every((ghost) => ghost.mode === "frightened")).toBe(
        true,
      );
    },
  );
});
