import { memo, useEffect, useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  cardFrames,
  exampleMoves,
  type CardFrame,
  type Mark,
  type Move,
  type Tone,
} from "../application/cardDemos";
import type { LessonId } from "../application/lab";
import { lessons } from "./lessons";
import { cardOrder, cardText } from "./cardLessons";
import { act, useAppDispatch, useAppSelector } from "./store";
import "./styles/library.css";

const colors: Record<Tone, string> = {
  idle: "#526175",
  current: "#38699c",
  pick: "#93641f",
  done: "#18745c",
  seen: "#67508c",
  blocked: "#20232a",
  path: "#11747a",
};
const legends: Record<LessonId, [Tone, string][]> = {
  greedy: [
    ["current", "Pac-Man"],
    ["pick", "Pellet under consideration"],
    ["seen", "Visited"],
  ],
  bfs: [
    ["current", "Current"],
    ["pick", "Queued"],
    ["seen", "Expanded"],
    ["path", "Final path"],
  ],
  dfs: [
    ["current", "Current"],
    ["pick", "On the stack"],
    ["done", "Open passage"],
    ["blocked", "Wall"],
  ],
  dijkstra: [
    ["current", "Current"],
    ["pick", "In the priority queue"],
    ["seen", "Settled"],
    ["path", "Final path"],
  ],
  astar: [
    ["current", "Current"],
    ["pick", "Open"],
    ["seen", "Closed"],
    ["path", "Final path"],
  ],
  minimax: [
    ["current", "Under comparison"],
    ["path", "Chosen branch"],
  ],
  random: [
    ["current", "Ghost"],
    ["done", "Legal move"],
    ["pick", "Selected"],
    ["blocked", "Wall"],
  ],
  shuffle: [
    ["current", "Current slot"],
    ["pick", "Random pick"],
    ["done", "Fixed slot"],
  ],
  collision: [
    ["current", "Pac-Man"],
    ["pick", "Target cell"],
    ["blocked", "Wall"],
  ],
  hash: [
    ["current", "Current operation"],
    ["done", "Complete"],
  ],
};
const classification = {
  A: "Additional",
  B: "Basic",
  BC: "Basic + comparison",
  C: "Comparison",
};

function DiagramNode({ mark }: { mark: Mark }) {
  const { x, y, label, note, actor } = mark;
  const size = mark.size ?? 43,
    tone = mark.tone ?? "idle";
  return (
    <g transform={`translate(${x} ${y})`} className={"diagram-node " + tone}>
      {mark.shape ? (
        <rect
          x={-size / 2}
          y={-size / 2}
          width={size}
          height={size}
          rx={mark.shape === "tile" ? 10 : 4}
          fill={colors[tone]}
        />
      ) : (
        <circle r={size / 2} fill={colors[tone]} />
      )}
      {actor === "pac" && (
        <path d="M0 0 L11 -8 A14 14 0 1 0 11 8 Z" fill="#ffdc52" />
      )}
      {actor === "ghost" && (
        <g>
          <path
            d="M-12 11v-11a12 12 0 0 1 24 0v11l-4-3-4 3-4-3-4 3-4-3z"
            fill="#ff92ad"
          />
          <g fill="#241627">
            <circle cx="-4" cy="-2" r="2" />
            <circle cx="4" cy="-2" r="2" />
          </g>
        </g>
      )}
      {actor === "food" && <circle r="6" fill="#ffe5ab" />}
      {mark.note && mark.shape === "tile" && tone === "current" && (
        <path
          d={`M0 ${-size / 2 - 15}v8`}
          stroke="#f3f5fa"
          strokeWidth={3}
          strokeLinecap="round"
        />
      )}
      {label && (
        <text
          className={
            mark.shape === "tile" && label.length === 1 ? "array-letter" : ""
          }
          textAnchor="middle"
          dominantBaseline="central"
        >
          {label}
        </text>
      )}
      {note && (
        <text className="mark-note" textAnchor="middle" y={size / 2 + 18}>
          {note}
        </text>
      )}
    </g>
  );
}
function Diagram({
  frame,
  title,
  shuffle,
}: {
  frame: CardFrame;
  title: string;
  shuffle: boolean;
}) {
  const labelId = useId();
  const coordinates = new Map(frame.marks.map((m) => [m.id, m]));
  return (
    <svg
      viewBox={shuffle ? "15 44 510 146" : "0 0 540 226"}
      role="img"
      aria-labelledby={labelId}
      className="card-diagram"
    >
      <title id={labelId}>{title + " — " + frame.caption}</title>
      {frame.lines?.map((line) => {
        const a = coordinates.get(line.from)!,
          b = coordinates.get(line.to)!;
        const x = (a.x + b.x) / 2,
          y = (a.y + b.y) / 2;
        return (
          <g key={a.id + "-" + b.id}>
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={line.lit ? "#64e8df" : "#505764"}
              strokeWidth={line.lit ? 5 : 2}
            />
            {line.cost !== undefined && (
              <g>
                <rect
                  x={x - 10}
                  y={y - 10}
                  width={20}
                  height={20}
                  rx={5}
                  fill="#171b22"
                />
                <text
                  x={x}
                  y={y + 5}
                  textAnchor="middle"
                  className="edge-weight"
                >
                  {line.cost}
                </text>
              </g>
            )}
          </g>
        );
      })}
      {frame.marks.map((m) => (
        <DiagramNode key={m.id} mark={m} />
      ))}
    </svg>
  );
}
function Complexity({ id }: { id: LessonId }) {
  const m = cardText[id];
  return (
    <details className="card-complexity">
      <summary>Complexity analysis</summary>
      <table>
        <tbody>
          {[
            ["Best-case time", m.best],
            ["Average-case time", m.average],
            ["Worst-case time", m.worst],
            ["Auxiliary space", m.space],
          ].map(([key, value]) => (
            <tr key={key}>
              <th scope="row">{key}</th>
              <td>
                <bdi>{value}</bdi>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{m.note}</p>
    </details>
  );
}
const AlgorithmCard = memo(function AlgorithmCard({ id }: { id: LessonId }) {
  const meta = cardText[id],
    category = lessons[id].classification;
  const [seed, setSeed] = useState(id === "shuffle" ? 71757 : 71584),
    [score, setScore] = useState(10),
    [moves, setMoves] = useState<Move[]>(exampleMoves),
    [randomCount, setRandomCount] = useState(3);
  const frames = useMemo(
    () => cardFrames(id, seed, score, moves, randomCount),
    [id, seed, score, moves, randomCount],
  );
  const [cursor, setCursor] = useState(0),
    [playing, setPlaying] = useState(false);
  const index = Math.min(cursor, frames.length - 1),
    frame = frames[index],
    end = index === frames.length - 1;
  const speed = useAppSelector((s) => s.lab.speed),
    dispatch = useAppDispatch();
  function go(n: number) {
    setPlaying(false);
    setCursor(n);
  }
  useEffect(() => {
    if (!playing || end) return;
    const timer = window.setTimeout(() => {
      setCursor(index + 1);
      if (index + 2 === frames.length) setPlaying(false);
    }, 3000 / speed);
    return () => window.clearTimeout(timer);
  }, [playing, index, end, speed, frames.length]);
  function fresh() {
    const next = new Uint32Array(1);
    crypto.getRandomValues(next);
    setSeed(next[0]);
    setRandomCount(3);
    go(0);
  }
  function direction(move: Move) {
    const next = [...moves.slice(0, Math.floor(index / 2)), move];
    setMoves(next);
    go(next.length * 2);
  }
  function randomMove() {
    const count = Math.floor(index / 2) + 1;
    if (count > randomCount) setRandomCount(count);
    go(count * 2);
  }
  const className = "algorithm-article lesson-" + id;
  return (
    <article
      id={id}
      tabIndex={-1}
      aria-labelledby={id + "-title"}
      className={className}
    >
      <header className="learning-header">
        <div>
          <h2 id={id + "-title"}>{meta.title}</h2>
          <p>{meta.role}</p>
        </div>
        <abbr title={classification[category]}>{category}</abbr>
      </header>
      <div className="card-teaching">
        <p>
          <strong>What does it do?</strong> {meta.what}
        </p>
        <p>
          <strong>How does it work?</strong> {meta.how}
        </p>
      </div>
      <section
        className="learning-stage"
        aria-label={meta.title + " visualization"}
      >
        <header className="stage-heading">
          <h3>{meta.title} visualization</h3>
          <span>
            Step {index + 1} / {frames.length}
          </span>
        </header>
        <Diagram title={meta.title} frame={frame} shuffle={id === "shuffle"} />
        <div className="card-legend">
          {legends[id].map(([tone, word]) => (
            <span key={tone}>
              <i style={{ background: colors[tone] }} />
              {word}
            </span>
          ))}
        </div>
        {frame.readout && (
          <p className="card-readout" dir="ltr">
            {frame.readout}
          </p>
        )}
        {frame.code && (
          <pre className="card-state" dir="ltr">
            {frame.code}
          </pre>
        )}
        {frame.table && (
          <div className="card-distances">
            <table
              aria-label={
                id === "astar" ? "Open set priorities" : "Tentative distances"
              }
            >
              <thead>
                <tr>
                  {frame.table.headings.map((v) => (
                    <th scope="col" key={v}>
                      {v}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {frame.table.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((v, j) => (
                      <td key={j}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="step-caption" aria-live={playing ? "off" : "polite"}>
          {frame.caption}
        </p>
        {(id === "collision" ||
          id === "random" ||
          id === "hash" ||
          id === "shuffle" ||
          id === "dfs") && (
          <div className="card-inputs">
            {id === "collision" &&
              (["↑", "←", "↓", "→"] as Move[]).map((d, i) => (
                <button
                  key={d}
                  aria-label={"Move " + ["up", "left", "down", "right"][i]}
                  disabled={frame.marks.some((m) => m.label === "×")}
                  onClick={() => direction(d)}
                >
                  {d}
                </button>
              ))}
            {id === "random" && (
              <button onClick={randomMove}>Random move</button>
            )}
            {(id === "dfs" || id === "random" || id === "shuffle") && (
              <button onClick={fresh}>
                {id === "shuffle" ? "New shuffle" : "New seed"}
              </button>
            )}
            {id === "hash" && (
              <label>
                Score{" "}
                <input
                  type="number"
                  min="0"
                  max="999999"
                  value={score}
                  onChange={(e) => {
                    setScore(
                      Math.max(
                        0,
                        Math.min(
                          999999,
                          Math.trunc(Number(e.target.value)) || 0,
                        ),
                      ),
                    );
                    go(frames.length - 1);
                  }}
                />
              </label>
            )}
          </div>
        )}
        <div className="card-controls">
          <button
            className="step-prev"
            disabled={!index}
            onClick={() => go(index - 1)}
          >
            ‹ Previous
          </button>
          <div className="replay-controls">
            <button onClick={() => go(0)} disabled={!index && !playing}>
              Reset
            </button>
            <button
              onClick={() => {
                if (end) setCursor(0);
                setPlaying(!playing);
              }}
            >
              {playing ? "Pause" : "Play"}
            </button>
            <label>
              <span className="visually-hidden">Playback speed</span>
              <select
                aria-label="Playback speed"
                value={speed}
                onChange={(e) => dispatch(act.speed(Number(e.target.value)))}
              >
                {[...new Set([3, 6, 12, speed])]
                  .sort((a, b) => a - b)
                  .map((n) => (
                    <option key={n} value={n}>
                      {+(n / 6).toFixed(2)}×
                    </option>
                  ))}
              </select>
            </label>
          </div>
          <button
            className="step-next"
            disabled={end}
            onClick={() => go(index + 1)}
          >
            Next ›
          </button>
        </div>
      </section>
      <Complexity id={id} />
    </article>
  );
});
export function AlgorithmLibrary() {
  return (
    <div className="learning-library">
      <h1>Algorithm library</h1>
      <nav aria-label="Table of contents" className="learning-contents">
        <h2>Table of contents</h2>
        <ol>
          {cardOrder.map((id) => (
            <li key={id}>
              <Link to={"#" + id}>{cardText[id].title}</Link>
            </li>
          ))}
        </ol>
      </nav>
      <div className="learning-column">
        {cardOrder.map((id) => (
          <AlgorithmCard id={id} key={id} />
        ))}
      </div>
    </div>
  );
}
