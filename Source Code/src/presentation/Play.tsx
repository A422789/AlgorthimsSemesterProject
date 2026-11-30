import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  act,
  game,
  publish,
  requestPlanner,
  resetSavedRun,
  restart,
  store,
  useAppDispatch,
  useAppSelector,
} from "./store";
import { ArcadeAudio } from "../infrastructure/arcadeAudio";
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
    [confirm, setConfirm] = useState<"restart" | "reset" | null>(null),
    [seed, setSeed] = useState(game.seed),
    [inspectedGhost, setInspectedGhost] = useState(0);
  const audio = useRef<ArcadeAudio | null>(null);
  function unlockAudio(opening = false) {
    if (store.getState().settings.mute) return;
    try {
      const current = (audio.current ??= new ArcadeAudio());
      const session = game;
      current.setMuted(false);
      void current
        .resume()
        .then(() => {
          if (
            opening &&
            audio.current === current &&
            game === session &&
            game.phase === "playing" &&
            !store.getState().settings.mute
          )
            current.play("start");
        })
        .catch(() => {
          // The browser may withhold playback until another user interaction.
        });
    } catch {
      /* Silent when audio is unavailable. */
    }
  }
  function begin() {
    const opening = game.phase === "ready" && game.tick === 0;
    game.play();
    if (game.phase === "playing") unlockAudio(opening);
  }
  function pause() {
    game.pause();
    audio.current?.silence();
  }
  function confirmRestart(mode: "restart" | "reset") {
    pause();
    publish();
    setConfirm(mode);
  }
  function toggleMute() {
    const mute = !store.getState().settings.mute;
    dispatch(act.setPreference({ key: "mute", value: mute }));
    if (mute) audio.current?.setMuted(true);
    else unlockAudio();
  }
  useEffect(() => {
    let raf = 0,
      last = 0,
      debt = 0,
      lastGame = game;
    const clear = () => {
      game.input = [0, 0];
      debt = 0;
      last = 0;
    };
    const toggle = () => {
      if (game.phase === "playing") pause();
      else begin();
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
        begin();
        clear();
        publish();
      } else if (e.key.toLowerCase() === "r") {
        confirmRestart("restart");
      }
    };
    const visibility = () => {
      if (document.hidden) {
        pause();
        clear();
        publish();
      }
    };
    const frame = (ms: number) => {
      if (lastGame !== game) {
        lastGame = game;
        audio.current?.silence();
        clear();
      }
      const elapsed = last ? Math.min(ms - last, (1000 / 60) * 5) : 0;
      last = ms;
      debt += elapsed;
      const { paths, visited, mute } = store.getState().settings;
      game.inspect = visited;
      const sound = mute ? null : audio.current;
      while (debt >= 1000 / 60) {
        if (sound && game.phase === "playing") {
          const { lives, combo } = game;
          const pellets = game.world.pellets.size;
          const power = game.world.power.size;
          game.step();
          const empowered = game.world.power.size < power;
          if (game.lives < lives) {
            sound.silence();
            sound.play(game.lives ? "hit" : "over");
          } else {
            if (empowered) sound.play("power");
            if (game.combo > (empowered ? 0 : combo)) sound.play("capture");
            else if (game.world.pellets.size < pellets) sound.play("pellet");
            if (["level complete", "won"].includes(game.phase))
              sound.play("clear");
          }
        } else game.step();
        debt -= 1000 / 60;
      }
      publish();
      if (ref.current) drawGame(ref.current, game, paths, visited);
      raf = requestAnimationFrame(frame);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", visibility);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", visibility);
      pause();
      clear();
      publish();
      void audio.current?.close().catch(() => {
        // Audio may already have been closed by the browser.
      });
      audio.current = null;
    };
  }, []);
  const change = () => {
    if (game.phase === "level complete") game.advance();
    else if (game.phase === "playing") pause();
    else if (["won", "game over"].includes(game.phase)) restart(seed);
    else begin();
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
    <div className="arcade">
      <div className="page-heading arcade-heading">
        <h1>Maze Circuit</h1>
        <div className="arcade-level">
          <span>Level {hud.level} / 5</span>
          <strong>{levelNames[hud.level - 1]}</strong>
        </div>
      </div>
      <div className="arcade-layout">
        <section className="arcade-console" aria-label="Game board">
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
          <div className="arcade-console-bar">
            <span
              className="arcade-status"
              data-phase={hud.phase}
              role="status"
            >
              {hud.phase.toUpperCase()}
              {hud.seconds ? " · Power " + hud.seconds + "s" : ""}
            </span>
            <label className="arcade-target-toggle">
              <input
                type="checkbox"
                checked={settings.paths}
                onChange={(e) =>
                  dispatch(
                    act.setPreference({
                      key: "paths",
                      value: e.target.checked,
                    }),
                  )
                }
              />
              Ghost target lines
            </label>
          </div>
          <div className="game-board">
            <canvas
              ref={ref}
              tabIndex={0}
              aria-label="Playable maze. Use arrow keys or WASD to move."
            />
            <div className="board-message" hidden={hud.phase === "playing"}>
              {hud.phase === "ready" ? (
                <>
                  Press <kbd>Enter</kbd> to start
                </>
              ) : (
                hud.phase.toUpperCase()
              )}
            </div>
          </div>
        </section>
        <aside
          className="control-rail arcade-controls"
          aria-label="Arcade controls"
        >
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
            <button onClick={() => confirmRestart("restart")}>
              Restart run
            </button>
            <div className="arcade-session-tools">
              <button onClick={toggleMute}>
                {settings.mute ? "Unmute" : "Mute"}
              </button>
              <button
                className="danger"
                onClick={() => confirmRestart("reset")}
              >
                Reset saved data
              </button>
            </div>
            {confirm && (
              <div className="panel">
                {confirm === "restart" ? (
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
                ) : (
                  <small>
                    Clear the saved high score and preferences, then return to
                    Level 1.
                  </small>
                )}
                <button
                  className={confirm === "reset" ? "danger" : undefined}
                  onClick={() => {
                    audio.current?.silence();
                    if (confirm === "reset") {
                      resetSavedRun();
                      setSeed(game.seed);
                      setInspectedGhost(0);
                    } else restart(seed);
                    setConfirm(null);
                    ref.current?.focus();
                  }}
                >
                  {confirm === "reset"
                    ? "Reset and restart"
                    : "Confirm restart"}
                </button>
                <button onClick={() => setConfirm(null)}>Cancel</button>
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
            <label>
              <input
                type="checkbox"
                checked={settings.visited}
                onChange={(e) =>
                  dispatch(
                    act.setPreference({
                      key: "visited",
                      value: e.target.checked,
                    }),
                  )
                }
              />{" "}
              Search history
            </label>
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
                        "Blinky · direct",
                        "Pinky · ambush",
                        "Inky · projection",
                        "Clyde · distance",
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
                    g: structuredClone(game.navigation(ghost)),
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
              Power pellets award 50 points and make active ghosts vulnerable.
            </small>
          </section>
        </aside>
      </div>
      {!hud.persistent && (
        <p role="status">
          Storage is unavailable. Records are kept for this session.
        </p>
      )}
    </div>
  );
}
