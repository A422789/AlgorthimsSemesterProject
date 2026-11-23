import { useState, useMemo, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { lessons, type LessonId } from "./lessons";
import { Icon } from "./Brand";
import { lessonRun } from "../application/lab";
import { scenario, presets } from "../application/experiments";
import { Graph, nodeName } from "./Graph";
import { SourceReference } from "./SourceReference";
import { LessonFigure } from "./LessonFigure";
import { act, useAppDispatch, useAppSelector } from "./store";
const ids = Object.keys(lessons) as LessonId[];
export const pname = (p: string) =>
  ({ bfs: "BFS", dijkstra: "Dijkstra", astar: "A*" })[p] ?? p;
export function Lab() {
  const { id: slug } = useParams();
  const id: LessonId =
    slug && ids.includes(slug as LessonId) ? (slug as LessonId) : "bfs";
  return <LabView key={id} id={id} />;
}
function LabView({ id }: { id: LessonId }) {
  const [seed, setSeed] = useState(71584),
    [fixture, setFixture] = useState(presets[8]),
    { g } = useMemo(() => scenario(fixture, seed), [fixture, seed]),
    [start, setStart] = useState(0),
    [goal, setGoal] = useState(23);
  const { steps, result, output } = useMemo(
    () => lessonRun(id, g, start, goal, seed),
    [id, g, start, goal, seed],
  );
  const [cursor, setCursor] = useState(steps.length),
    [running, setRunning] = useState(false),
    [hud, setHud] = useState(true),
    [zoom, setZoom] = useState(1),
    [layout, setLayout] = useState("graph");
  const dispatch = useAppDispatch(),
    speed = useAppSelector((s) => s.lab.speed),
    selected = Math.min(cursor, steps.length),
    finished = selected === steps.length;
  useEffect(() => {
    dispatch(act.view({ id, cursor: selected }));
  }, [dispatch, id, selected]);
  useEffect(() => {
    if (!running) return;
    if (selected >= steps.length) {
      setRunning(false);
      return;
    }
    const t = setTimeout(() => setCursor((c) => c + 1), 1000 / speed);
    return () => clearTimeout(t);
  }, [running, selected, speed, steps.length]);
  function reset() {
    setCursor(0);
    setRunning(false);
  }
  const names = g.edges.map(
    (_, i) =>
      g.open?.[i] && (
        <option key={i} value={i}>
          {nodeName(i, true)}
        </option>
      ),
  );
  const inspected = steps.slice(0, selected);
  const frontier = new Map<number, number>();
  if (result && start !== goal) frontier.set(start, 0);
  for (const e of inspected) {
    if (e.kind === "expand") frontier.delete(e.node!);
    else if (e.kind === "discover" || e.kind === "relax")
      frontier.set(e.node!, e.value ?? 0);
  }
  const changeFixture = (name: string) => {
    const data = scenario(name, seed);
    setFixture(name);
    setStart(data.start);
    setGoal(data.goal);
    reset();
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Interactive algorithm lab</p>
          <h1>{result ? "Pathfinding studio" : lessons[id].name}</h1>
          <p className="subtitle">
            {result
              ? "Trace a route, inspect the search, and replay every decision."
              : lessons[id].purpose}
          </p>
        </div>
        <Link className="button" to="/play">
          <Icon name="game" />
          Play arcade
        </Link>
      </div>
      <div className="workspace">
        <aside className="control-rail">
          <section className="rail-section">
            <h2 className="section-title">
              <Icon name="layers" />
              Algorithm
            </h2>
            <div className="algo-grid">
              {(["bfs", "dijkstra", "astar", "dfs"] as LessonId[]).map(
                (p, i) => (
                  <Link
                    key={p}
                    className={"algo-card " + (p === id ? "selected" : "")}
                    to={"/lab/" + p}
                  >
                    <Icon name={["layers", "bolt", "target", "maze"][i]} />
                    {p === "dfs" ? "DFS maze" : pname(p)}
                  </Link>
                ),
              )}
            </div>
            <Link className="sub-link" to="/lab">
              All ten algorithms ↗
            </Link>
          </section>
          <section className="rail-section">
            <h2 className="section-title">
              <Icon name="route" />
              Scenario
            </h2>
            {result && (
              <select
                aria-label="Lab fixture"
                value={fixture}
                onChange={(e) => changeFixture(e.target.value)}
              >
                {[presets[8], presets[6], presets[7]].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            )}
            {!["dfs", "shuffle"].includes(id) && (
              <div className="control-row">
                <label className="field">
                  <span>Start node</span>
                  <select
                    value={start}
                    onChange={(e) => {
                      setStart(+e.target.value);
                      reset();
                    }}
                  >
                    {names}
                  </select>
                </label>
                <label className="field">
                  <span>Target node</span>
                  <select
                    value={goal}
                    onChange={(e) => {
                      setGoal(+e.target.value);
                      reset();
                    }}
                  >
                    {names}
                  </select>
                </label>
              </div>
            )}
            <label className="field">
              <span>Random seed</span>
              <input
                type="number"
                min="0"
                max="4294967295"
                value={seed}
                onChange={(e) => {
                  setSeed(
                    Math.min(
                      4294967295,
                      Math.max(0, Math.trunc(+e.target.value)),
                    ),
                  );
                  reset();
                }}
              />
            </label>
          </section>
          <section className="rail-section">
            <h2 className="section-title">
              <Icon name="pulse" />
              Playback
            </h2>
            <button
              className="primary"
              onClick={() => {
                if (finished) setCursor(0);
                setRunning(!running);
              }}
            >
              <Icon name={running ? "pause" : "play"} />
              {running ? "Pause" : finished ? "Replay search" : "Run algorithm"}
            </button>
            <div className="control-row">
              <button
                onClick={() => {
                  setRunning(false);
                  setCursor(Math.max(0, selected - 1));
                }}
                disabled={!selected}
              >
                Previous
              </button>
              <button
                onClick={() => {
                  setRunning(false);
                  setCursor(Math.min(steps.length, selected + 1));
                }}
                disabled={finished}
              >
                Step
              </button>
              <button aria-label="Reset trace" onClick={reset}>
                <Icon name="reset" />
              </button>
            </div>
            <label className="field">
              <span>Speed · {speed} steps/s</span>
              <input
                type="range"
                min="1"
                max="30"
                value={speed}
                onChange={(e) => dispatch(act.speed(+e.target.value))}
              />
            </label>
          </section>
        </aside>
        <section className="stage">
          <div className="stage-header">
            <strong className="stage-title">
              <Icon name="graph" />
              {result ? fixture : "Trace viewer"}
            </strong>
            <span className="pill">
              {finished ? output : running ? "Running" : "Inspecting"}
            </span>
          </div>
          <div className="plot graph-grid">
            <div className="plot-controls">
              <button onClick={() => setHud(!hud)}>
                <Icon name="eye" />
                {hud ? "Hide HUD" : "Show HUD"}
              </button>
              {result && (
                <>
                  <button
                    aria-label="Zoom in"
                    onClick={() => setZoom(Math.min(2.5, zoom + 0.2))}
                  >
                    +
                  </button>
                  <button
                    aria-label="Zoom out"
                    onClick={() => setZoom(Math.max(0.6, zoom - 0.2))}
                  >
                    −
                  </button>
                  <button
                    onClick={() =>
                      setLayout(layout === "graph" ? "maze" : "graph")
                    }
                  >
                    {layout === "graph" ? "Tile view" : "Graph view"}
                  </button>
                </>
              )}
            </div>
            {result ? (
              <Graph
                key={id + layout}
                g={g}
                steps={steps}
                cursor={selected}
                start={start}
                goal={goal}
                result={result}
                grid={layout === "maze"}
                zoom={zoom}
              />
            ) : (
              <LessonFigure id={id} steps={steps} cursor={selected} />
            )}
            {result && (
              <div className="floating-legend">
                <i className="active" />
                Active
                <i className="visited" />
                Visited
                <i className="path" />
                Path
              </div>
            )}
          </div>
          {hud && (
            <div className="stage-footer">
              <span>{steps[selected - 1]?.text ?? "Ready to explore"}</span>
              <span>
                {selected} / {steps.length}
              </span>
            </div>
          )}
        </section>
      </div>
      {result && (
        <div className="stat-strip">
          {[
            ["Path length", result.steps ?? "—", "edges"],
            ["Route cost", result.cost ?? "—", "units"],
            ["Expanded", result.expanded, "nodes"],
            ["Planner", pname(id), ""],
          ].map(([k, v, u]) => (
            <div key={k}>
              <small>{k}</small>
              <strong>
                {v} <em>{u}</em>
              </strong>
            </div>
          ))}
        </div>
      )}
      {result && (
        <details className="panel lesson-notes">
          <summary>
            Search frontier · {frontier.size}{" "}
            {frontier.size === 1 ? "vertex" : "vertices"}
          </summary>
          <p>
            Current candidates with their distance from the start. Expand events
            remove a processed vertex.
          </p>
          <div className="control-row">
            {Array.from(frontier, ([n, d]) => (
              <kbd key={n}>
                {nodeName(n, true)} · {d}
              </kbd>
            ))}
          </div>
        </details>
      )}
      <details className="panel lesson-notes">
        <summary>How {lessons[id].name} works</summary>
        <p>{lessons[id].explanation}</p>
        <p>{lessons[id].use}</p>
        <pre>{lessons[id].pseudocode.join("\n")}</pre>
        <p>{lessons[id].complexity}</p>
        <ul>
          {lessons[id].edgeCases.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </details>
      <SourceReference id={id} />
    </>
  );
}
