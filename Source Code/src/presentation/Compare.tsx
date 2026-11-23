import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  scenario,
  presets,
  scenarioFingerprint,
} from "../application/experiments";
import { search } from "../domain/search";
import { type Planner, type Step } from "../domain/graph";
import { act, useAppDispatch, useAppSelector } from "./store";
import { Graph } from "./Graph";
import { pname } from "./Lab";
import { lessons } from "./lessons";
const planners: Planner[] = ["bfs", "dijkstra", "astar"];
export function Compare() {
  const [query] = useSearchParams(),
    capture = useAppSelector((s) => s.comparison.capture),
    [preset, setPreset] = useState(
      query.has("capture") && capture ? "Captured chase" : presets[8],
    );
  const [seed, setSeed] = useState(71584),
    [active, setActive] = useState<Planner[]>(planners),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(16);
  const dispatch = useAppDispatch(),
    cursor = useAppSelector((s) => s.comparison.cursor);
  const input = useMemo(
    () =>
      preset === "Captured chase" && capture ? capture : scenario(preset, seed),
    [capture, preset, seed],
  );
  const runs = useMemo(
    () =>
      active.map((planner) => {
        const steps: Step[] = [];
        const result = search(input.g, input.start, input.goal, planner, (e) =>
          steps.push(e),
        );
        steps.push({
          kind: "finish",
          text: result.found ? "Route found" : "No path",
        });
        let elapsed = performance.now();
        search(input.g, input.start, input.goal, planner);
        elapsed = performance.now() - elapsed;
        return { planner, steps, result, elapsed };
      }),
    [active, input],
  );
  const max = Math.max(1, ...runs.map((r) => r.steps.length)),
    effectiveSeed =
      preset === "Captured chase" && capture ? capture.seed : seed,
    fingerprint = useMemo(
      () => scenarioFingerprint(input, effectiveSeed),
      [input, effectiveSeed],
    );
  useEffect(() => {
    dispatch(act.step(max));
    setPlaying(false);
  }, [max, input, dispatch]);
  useEffect(() => {
    if (!playing) return;
    if (cursor >= max) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => dispatch(act.step(cursor + 1)), 1000 / speed);
    return () => clearTimeout(t);
  }, [playing, cursor, max, dispatch, speed]);
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Search analysis</p>
          <h1>Planner comparison</h1>
          <p className="subtitle">
            Three searches on one frozen graph, with a shared playback clock.
          </p>
        </div>
      </div>
      <div className="panel compare-tools">
        <label className="field">
          Fixture
          <select value={preset} onChange={(e) => setPreset(e.target.value)}>
            {[...presets, ...(capture ? ["Captured chase"] : [])].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Seed
          <input
            type="number"
            value={effectiveSeed}
            disabled={preset === "Captured chase"}
            onChange={(e) => setSeed(+e.target.value >>> 0)}
          />
        </label>
        <div>
          {planners.map((p) => (
            <label key={p}>
              <input
                type="checkbox"
                checked={active.includes(p)}
                disabled={active.length === 1 && active[0] === p}
                onChange={() =>
                  setActive(
                    active.includes(p)
                      ? active.filter((v) => v !== p)
                      : [...active, p],
                  )
                }
              />
              {pname(p)}{" "}
            </label>
          ))}
        </div>
      </div>
      <div className="comparison-panels">
        {runs.map((r) => (
          <article key={r.planner} className="panel">
            <h2>{pname(r.planner)}</h2>
            <div className="graph-grid">
              <Graph
                {...input}
                compact
                cursor={Math.min(cursor, r.steps.length)}
                steps={r.steps}
                result={r.result}
              />
            </div>
            <p>
              {r.result.found
                ? r.result.steps + " steps · cost " + r.result.cost
                : "No path"}{" "}
              · {r.result.expanded} expanded
            </p>
          </article>
        ))}
      </div>
      <div className="panel">
        <div className="control-row">
          <button
            onClick={() => {
              if (cursor >= max) dispatch(act.step(0));
              setPlaying(!playing);
            }}
          >
            {playing ? "Pause" : "Replay"}
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              dispatch(act.step(Math.max(0, cursor - 1)));
            }}
          >
            Previous
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              dispatch(act.step(Math.min(max, cursor + 1)));
            }}
          >
            Step
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              dispatch(act.step(0));
            }}
          >
            Reset
          </button>
          <label>
            Speed{" "}
            <input
              aria-label="Comparison speed"
              type="number"
              min="1"
              max="100"
              value={speed}
              onChange={(e) =>
                setSpeed(Math.min(100, Math.max(1, +e.target.value)))
              }
            />
          </label>
          <span>
            {cursor} / {max}
          </span>
        </div>
        <input
          aria-label="Comparison step"
          type="range"
          value={Math.min(cursor, max)}
          max={max}
          onChange={(e) => {
            setPlaying(false);
            dispatch(act.step(+e.target.value));
          }}
        />
        <div className="scroll-table">
          <table className="data-table">
            <thead>
              <tr>
                {[
                  "Planner",
                  "Steps",
                  "Cost",
                  "Expanded",
                  "Discovered",
                  "Relaxations",
                  "Single call (ms)",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.planner}>
                  {[
                    pname(r.planner),
                    r.result.steps ?? "—",
                    r.result.cost ?? "—",
                    r.result.expanded,
                    r.result.discovered,
                    r.result.relaxations,
                    r.elapsed.toFixed(3),
                  ].map((v, i) => (
                    <td key={i}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Input {fingerprint} · Start {input.start} · Target {input.goal}. BFS
          minimizes edges. Dijkstra and A* minimize cost. Expanded counts unique
          processed vertices. Time covers one browser call with tracing disabled.
        </p>
        <details>
          <summary>Time and space complexity</summary>
          <dl>
            {runs.map(({ planner }) => (
              <div key={planner}>
                <dt>{pname(planner)}</dt>
                <dd>{lessons[planner].complexity}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
    </>
  );
}
