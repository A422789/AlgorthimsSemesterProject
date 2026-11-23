import type { ReactNode } from "react";
import type { Step } from "../domain/graph";
import "./styles/lesson-figure.css";

type Props = { id: string; steps: Step[]; cursor: number };

function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="lf-metric">
      <small>{label}</small>
      <strong>{children}</strong>
    </div>
  );
}

function Carving({ seen }: { seen: Step[] }) {
  const stack = [10];
  const floor = new Set(stack);
  for (const step of seen) {
    if (
      step.kind === "carve" &&
      step.node !== undefined &&
      step.other !== undefined
    ) {
      floor.add(step.node);
      floor.add((step.node + step.other) / 2);
      stack.push(step.node);
    } else if (step.kind === "backtrack") {
      stack.pop();
    } else if (step.kind === "loop" && step.node !== undefined) {
      floor.add(step.node);
    }
  }
  const tip = stack.at(-1);
  return (
    <div className="lf-carve">
      <div
        role="img"
        aria-label={`Nine-by-nine maze with ${floor.size} carved tiles. Stack depth ${stack.length}.`}
        className="lf-maze"
      >
        {Array.from({ length: 81 }, (_, n) => (
          <span
            key={n}
            className={
              n === tip
                ? "current"
                : stack.includes(n)
                  ? "stack"
                  : floor.has(n)
                    ? "floor"
                    : "wall"
            }
          >
            {n === tip ? "◆" : ""}
          </span>
        ))}
      </div>
      <div className="lf-stack">
        <small>DFS stack · depth {stack.length}</small>
        <div>
          {stack.length ? (
            stack.slice(-6).map((n, i, tail) => (
              <span key={n} className={i === tail.length - 1 ? "current" : ""}>
                {n}
              </span>
            ))
          ) : (
            <span>Empty</span>
          )}
        </div>
      </div>
    </div>
  );
}

function Greedy({ steps, seen }: { steps: Step[]; seen: Step[] }) {
  const candidates = steps.filter((s) => s.kind === "candidate");
  const scanned = seen.filter((s) => s.kind === "candidate");
  let best: Step | undefined;
  for (const candidate of scanned) {
    if (candidate.value === undefined || candidate.value < 0) continue;
    if (
      !best ||
      candidate.value < best.value! ||
      (candidate.value === best.value && candidate.node! < best.node!)
    )
      best = candidate;
  }
  const maxDistance = Math.max(1, ...scanned.map((s) => s.value ?? 0));
  const inspected = new Set(scanned.map((s) => s.node));
  const shown = Array.from(
    new Set([
      ...(best ? [best] : []),
      ...candidates.slice(
        Math.max(0, scanned.length - 6),
        Math.max(0, scanned.length - 6) + 7,
      ),
    ]),
  );
  return (
    <div className="lf-greedy">
      <div className="lf-totals">
        <Metric label="Candidates checked">
          {scanned.length} / {candidates.length}
        </Metric>
        <Metric label="Closest reachable">
          {best ? "Tile " + best.node : "—"}
        </Metric>
      </div>
      <div className="lf-bars">
        {shown.map((s) => (
          <div key={s.node} className={s === best ? "best" : ""}>
            <span>Tile {s.node}</span>
            <div className="lf-track">
              <i
                style={{
                  width:
                    inspected.has(s.node) &&
                    s.value !== undefined &&
                    s.value >= 0
                      ? Math.max(3, (100 * s.value) / maxDistance) + "%"
                      : 0,
                }}
              />
            </div>
            <b>
              {inspected.has(s.node) ? (s.value === -1 ? "∞" : s.value) : "—"}
            </b>
          </div>
        ))}
      </div>
      <small>Shortest reachable distance in tile steps</small>
    </div>
  );
}

function Tactics({ seen }: { seen: Step[] }) {
  const moves = seen.filter((s) => s.kind === "min" || s.kind === "max");
  const current = moves.at(-1);
  // A MIN result follows the MAX replies for one player response in this depth-first search.
  const group: Step[] = [];
  for (
    let i = moves.length - (current?.kind === "min" ? 2 : 1);
    i >= 0 && moves[i].kind === "max";
    i--
  ) {
    group.unshift(moves[i]);
  }
  const lineage = current?.items;
  const root = lineage?.[0];
  const player =
    lineage?.[1] ?? (current?.kind === "min" ? current.node : undefined);
  return (
    <div className="lf-tree">
      <div className="lf-tree-node">
        <small>Ghost · MAX</small>
        <b>{root === undefined ? "Tactical branch" : "Move " + root}</b>
      </div>
      <div className="lf-branch-line" />
      <div
        className={"lf-tree-node " + (current?.kind === "min" ? "chosen" : "")}
      >
        <small>Player · MIN</small>
        <b>{player === undefined ? "Player response" : "Move " + player}</b>
        {current?.kind === "min" && <span>Utility {current.value}</span>}
      </div>
      <div className="lf-branch-line" />
      <div className="lf-leaves">
        {group.length ? (
          group.slice(-6).map((s, i) => (
            <div
              key={i}
              className={"lf-tree-node " + (s === current ? "chosen" : "")}
            >
              <small>MAX · {s.node}</small>
              <b>{s.value}</b>
            </div>
          ))
        ) : (
          <small>
            {current ? "Terminal response" : "No evaluated replies yet"}
          </small>
        )}
      </div>
    </div>
  );
}

function Shuffle({ steps, seen }: { steps: Step[]; seen: Step[] }) {
  const first = steps.find((s) => s.kind === "swap");
  const swap = seen.filter((s) => s.kind === "swap").at(-1);
  const items = (swap?.items ?? first?.items ?? []).slice();
  if (!swap && first?.node !== undefined && first.other !== undefined) {
    const { node: i, other: j } = first;
    [items[i], items[j]] = [items[j], items[i]];
  }
  return (
    <div className="lf-array-view">
      <div className="lf-array">
        {items.map((value, i) => (
          <div
            className={
              "lf-slot " +
              (i === swap?.node ? "chosen" : i === swap?.other ? "drawn" : "")
            }
            key={i}
          >
            <small>[{i}]</small>
            <b>{value}</b>
            <span>
              {i === swap?.node && i === swap?.other
                ? "i = j"
                : i === swap?.node
                  ? "i"
                  : i === swap?.other
                    ? "j"
                    : " "}
            </span>
          </div>
        ))}
      </div>
      <div className="lf-totals">
        <Metric label="Shuffle index">{swap?.node ?? "—"}</Metric>
        <Metric label="Drawn index">{swap?.other ?? "—"}</Metric>
      </div>
    </div>
  );
}

function Draw({ seen }: { seen: Step[] }) {
  const draws = seen.filter((s) => s.kind === "draw");
  const draw = draws.at(-1);
  return (
    <div className="lf-draw">
      <div className="lf-totals">
        <Metric label="Seeded draw">{draws.length}</Metric>
        <Metric label="Eligible moves">{draw?.items?.length ?? "—"}</Metric>
      </div>
      <div className="lf-choices">
        {draw ? (
          draw.items?.length ? (
            draw.items.map((tile) => (
              <div
                key={tile}
                className={"lf-choice " + (draw.node === tile ? "chosen" : "")}
              >
                <small>Tile</small>
                <b>{tile}</b>
                <span>{draw.node === tile ? "Selected" : "Eligible"}</span>
              </div>
            ))
          ) : (
            <span>No legal neighbors</span>
          )
        ) : (
          <small>Step to inspect the first draw.</small>
        )}
      </div>
      {draw && (
        <div className="lf-history">
          <small>Decision sequence</small>
          <p>{draws.map((s) => s.node).join(" → ")}</p>
        </div>
      )}
    </div>
  );
}

function Collision({ seen }: { seen: Step[] }) {
  const step = seen.filter((s) => s.kind === "collision").at(-1);
  const match = step?.text.match(/Player (\d+) → (\d+) · ghost (\d+) → (\d+)/);
  const points = step?.items ?? match?.slice(1).map(Number);
  const hit =
    step?.value === undefined
      ? step?.text.endsWith("contact")
      : Boolean(step.value);
  return (
    <div className="lf-contact">
      <div className="lf-contact-head">
        <small>Actor</small>
        <small>Previous tile</small>
        <small>Next tile</small>
      </div>
      {["Player", "Ghost"].map((actor, i) => (
        <div key={actor} className={"lf-lane " + (i ? "ghost" : "player")}>
          <span>
            <i />
            {actor}
          </span>
          <b>{points?.[i * 2] ?? "—"}</b>
          <b>{points?.[i * 2 + 1] ?? "—"}</b>
        </div>
      ))}
      <div className={"lf-outcome " + (hit ? "contact" : "")}>
        <small>Contact test</small>
        <b>{!step ? "Awaiting step" : hit ? "Contact detected" : "Clear"}</b>
      </div>
    </div>
  );
}

function Fingerprint({ steps, seen }: { steps: Step[]; seen: Step[] }) {
  const bytes = steps.filter((s) => s.kind === "hash" && s.value !== undefined);
  const read = seen.filter((s) => s.kind === "hash");
  const current = read.at(-1);
  const index = read.length - 1;
  const digest =
    current?.node?.toString(16).padStart(8, "0") ??
    current?.text.match(/→ ([a-f0-9]{8})/i)?.[1] ??
    "811c9dc5";
  const first = Math.max(0, Math.min(index - 2, bytes.length - 8));
  const canonical = new TextDecoder().decode(
    Uint8Array.from(bytes.map((s) => s.value!)),
  );
  return (
    <div className="lf-hash">
      <small>Canonical UTF-8 input</small>
      <code>{canonical}</code>
      <div className="lf-bytes">
        {bytes.slice(first, first + 8).map((s, i) => (
          <span
            className={
              i + first === index ? "chosen" : i + first < index ? "read" : ""
            }
            key={i + first}
          >
            {s.value!.toString(16).toUpperCase().padStart(2, "0")}
          </span>
        ))}
      </div>
      <div className="lf-totals">
        <Metric label="Bytes processed">
          {read.length} / {bytes.length}
        </Metric>
        <Metric label="FNV-1a · 32-bit">{digest}</Metric>
      </div>
    </div>
  );
}

const labels: Record<string, string> = {
  dfs: "Carving and backtracking",
  greedy: "Candidate distances",
  minimax: "Tactical search tree",
  shuffle: "Placement permutation",
  random: "Frightened movement",
  collision: "Actor contact",
  hash: "Canonical state fingerprint",
};

export function LessonFigure({ id, steps, cursor }: Props) {
  const seen = steps.slice(0, Math.max(0, cursor));
  const current = seen.at(-1);
  let body: ReactNode;
  switch (id) {
    case "dfs":
      body = <Carving seen={seen} />;
      break;
    case "greedy":
      body = <Greedy steps={steps} seen={seen} />;
      break;
    case "minimax":
      body = <Tactics seen={seen} />;
      break;
    case "shuffle":
      body = <Shuffle steps={steps} seen={seen} />;
      break;
    case "random":
      body = <Draw seen={seen} />;
      break;
    case "collision":
      body = <Collision seen={seen} />;
      break;
    case "hash":
      body = <Fingerprint steps={steps} seen={seen} />;
      break;
    default:
      return null;
  }
  return (
    <figure className={"lesson-figure lf-" + id} aria-label={labels[id]}>
      <header>
        <h3>{labels[id]}</h3>
        <span>
          {Math.min(steps.length, Math.max(0, cursor))} / {steps.length}
        </span>
      </header>
      <div className="lf-workbench">{body}</div>
      <figcaption>{current?.text ?? "Ready for the first step."}</figcaption>
    </figure>
  );
}

export default LessonFigure;
