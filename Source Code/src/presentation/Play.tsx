import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  act,
  game,
  publish,
  requestPlanner,
  restart,
  store,
  useAppDispatch,
  useAppSelector,
} from "./store";
import { drawGame } from "../infrastructure/renderGame";
import { levelNames } from "../config/levels";
import { Icon } from "./Brand";
import type { Planner } from "../domain/graph";
export function Play() {
  const hud = useAppSelector((s) => s.game),
    settings = useAppSelector((s) => s.settings),
    dispatch = useAppDispatch(),
    go = useNavigate();
  const ref = useRef<HTMLCanvasElement>(null),
    [confirm, setConfirm] = useState(false),
    [seed, setSeed] = useState(game.seed),
    [inspectedGhost, setInspectedGhost] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  function sound() {
    if (store.getState().settings.mute) return;
    try {
      audio.current ??= new AudioContext();
      void audio.current.resume();
    } catch {
      /* Silent when audio is unavailable. */
    }
  }
  useEffect(() => {
    let raf = 0,
      last = 0,
      debt = 0,
      prevScore = game.score,
      lastGame = game;
    const clear = () => {
      game.input = [0, 0];
      debt = 0;
      last = 0;
    };
    const toggle = () => {
      if (game.phase === "playing") game.pause();
      else game.play();
      clear();
      publish();
    };
    const key = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName) ||
        target.isContentEditable ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        (e.target instanceof HTMLButtonElement && e.key === "Enter")
      )
        return;
      const d: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        a: [-1, 0],
        d: [1, 0],
        w: [0, -1],
        s: [0, 1],
      };
      if (d[e.key]) {
        e.preventDefault();
        game.turn(...d[e.key]);
        return;
      }
      if (e.repeat) return;
      if (["p", "Escape"].includes(e.key)) {
        e.preventDefault();
        toggle();
      } else if (e.key === "Enter") {
        sound();
        game.play();
        clear();
        publish();
      } else if (e.key.toLowerCase() === "r") {
        game.pause();
        publish();
        setConfirm(true);
      }
    };
    const visibility = () => {
      if (document.hidden) {
        game.pause();
        clear();
        publish();
      }
    };
    const frame = (ms: number) => {
      if (lastGame !== game) {
        lastGame = game;
        clear();
      }
      const elapsed = last ? Math.min(ms - last, (1000 / 60) * 5) : 0;
      last = ms;
      debt += elapsed;
      game.inspect = store.getState().settings.visited;
      while (debt >= 1000 / 60) {
        game.step();
        debt -= 1000 / 60;
      }
      publish();
      if (
        prevScore < game.score &&
        !store.getState().settings.mute &&
        audio.current?.state === "running"
      ) {
        const ctx = audio.current,
          o = ctx.createOscillator(),
          gain = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(440, ctx.currentTime);
        o.frequency.exponentialRampToValueAtTime(750, ctx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.035, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
        o.connect(gain);
        gain.connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + 0.06);
      }
      prevScore = game.score;
      if (ref.current)
        drawGame(
          ref.current,
          game,
          store.getState().settings.paths,
          store.getState().settings.visited,
        );
      raf = requestAnimationFrame(frame);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", visibility);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", visibility);
      game.pause();
      clear();
      publish();
      if (audio.current) void audio.current.close();
      audio.current = null;
    };
  }, []);
  const change = () => {
    sound();
    if (game.phase === "level complete") game.advance();
    else if (game.phase === "playing") game.pause();
    else if (["won", "game over"].includes(game.phase)) restart(seed);
    else game.play();
    publish();
    ref.current?.focus();
  };
  const label = {
    ready: "Start game",
    playing: "Pause game",
    paused: "Resume game",
    "life reset": "Respawning",
    "level complete": "Next level",
    "game over": "Play again",
    won: "Play again",
  }[hud.phase];
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Arcade</p>
          <h1>Maze Circuit</h1>
          <p className="subtitle">
            Clear the maze. Read the pursuit. Choose your next turn.
          </p>
        </div>
        <span className="pill">
          Level {hud.level} / 5 · {levelNames[hud.level - 1]}
        </span>
      </div>
      <div className="workspace">
        <aside className="control-rail">
          <section className="rail-section">
            <h2 className="section-title">
              <Icon name="game" />
              Session
            </h2>
            <button
              className="primary"
              disabled={hud.phase === "life reset"}
              onClick={change}
            >
              {label}
            </button>
            <button
              onClick={() => {
                game.pause();
                publish();
                setConfirm(true);
              }}
            >
              Restart run
            </button>
            {confirm && (
              <div className="panel">
                <label className="field">
                  New run seed
                  <input
                    type="number"
                    min={0}
                    max={4294967295}
                    value={seed}
                    onChange={(e) => setSeed(Number(e.target.value) >>> 0)}
                  />
                </label>
                <button
                  onClick={() => {
                    restart(seed);
                    setConfirm(false);
                  }}
                >
                  Confirm restart
                </button>
                <button onClick={() => setConfirm(false)}>Cancel</button>
              </div>
            )}
          </section>
          <section className="rail-section">
            <h2 className="section-title">Ghost navigation</h2>
            <label className="field">
              Pathfinding strategy
              <select
                value={hud.planner}
                onChange={(e) =>
                  dispatch(requestPlanner(e.target.value as Planner))
                }
              >
                <option value="bfs">BFS</option>
                <option value="dijkstra">Dijkstra</option>
                <option value="astar">A*</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={hud.minimax}
                onChange={(e) => {
                  game.minimax = e.target.checked;
                  publish();
                }}
              />{" "}
              Tactical Minimax
            </label>
            <label>
              <input
                type="checkbox"
                checked={hud.greedy}
                onChange={(e) => {
                  game.greedy = e.target.checked;
                  game.refreshHint();
                  publish();
                }}
              />{" "}
              Greedy food hint
            </label>
            {(["paths", "visited"] as const).map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={settings[k]}
                  onChange={(e) =>
                    dispatch(
                      act.setPreference({ key: k, value: e.target.checked }),
                    )
                  }
                />{" "}
                {k === "paths" ? "Ghost routes" : "Search history"}
              </label>
            ))}
            <label className="field">
              Capture ghost
              <select
                value={Math.min(inspectedGhost, game.ghosts.length - 1)}
                onChange={(e) => setInspectedGhost(Number(e.target.value))}
              >
                {game.ghosts.map((g) => (
                  <option key={g.id} value={g.id}>
                    {
                      [
                        "Red · direct",
                        "Pink · ambush",
                        "Cyan · projection",
                        "Orange · distance",
                      ][g.id]
                    }
                  </option>
                ))}
              </select>
            </label>
            <button
              onClick={() => {
                const ghost =
                  game.ghosts[Math.min(inspectedGhost, game.ghosts.length - 1)];
                dispatch(
                  act.snapshot({
                    g: structuredClone(game.world.g),
                    seed: (game.seed + game.level - 1) >>> 0,
                    start: ghost.at,
                    goal: game.target(ghost),
                  }),
                );
                go("/compare?capture=1");
              }}
            >
              Compare this chase
            </button>
          </section>
          <section className="rail-section">
            <h2 className="section-title">
              <Icon name="keyboard" />
              Controls
            </h2>
            <span>
              Move · <kbd>WASD</kbd> or arrows
            </span>
            <span>
              Pause · <kbd>P</kbd> or <kbd>Esc</kbd>
            </span>
            <small>
              Yellow shards award 50 points and make pursuing ghosts vulnerable.
            </small>
          </section>
        </aside>
        <div className="stage">
          <div className="stage-header">
            <strong>{levelNames[hud.level - 1]}</strong>
            <span className="status ready" role="status">
              {hud.phase.toUpperCase()}
              {hud.seconds ? " · Power " + hud.seconds + "s" : ""}
            </span>
          </div>
          <div className="game-board graph-grid">
            <canvas
              ref={ref}
              tabIndex={0}
              aria-label="Playable maze. Use arrow keys or WASD to move."
            />
            <div className="board-message" hidden={hud.phase === "playing"}>
              {hud.phase === "ready"
                ? "Press Enter to start"
                : hud.phase.toUpperCase()}
            </div>
          </div>
          <div className="game-hud">
            {[
              ["Score", hud.score],
              ["Best", hud.best],
              ["Lives", hud.lives],
              ["Pellets", hud.remaining],
            ].map(([k, v]) => (
              <div key={k} className="hud-stat">
                <small>{k}</small>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
      {!hud.persistent && (
        <p role="status">
          Storage is unavailable. Records are kept for this session.
        </p>
      )}
    </>
  );
}
