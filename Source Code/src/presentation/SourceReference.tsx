import { useState } from "react";
import type { LessonId } from "../application/lab";
const files = import.meta.glob("../domain/*.ts", {
  query: "?raw",
  import: "default",
});
const modules: Record<LessonId, string> = {
  bfs: "search",
  dijkstra: "search",
  astar: "search",
  dfs: "behaviors",
  greedy: "behaviors",
  minimax: "behaviors",
  random: "behaviors",
  shuffle: "graph",
  collision: "behaviors",
  hash: "graph",
};
const cases: Record<LessonId, string> = {
  bfs: "TC-014",
  dijkstra: "TC-015",
  astar: "TC-016",
  dfs: "TC-005–006",
  greedy: "TC-019",
  minimax: "TC-020",
  random: "TC-018",
  shuffle: "TC-007",
  collision: "TC-010–012",
  hash: "TC-022",
};
export function SourceReference({ id }: { id: LessonId }) {
  const [source, setSource] = useState(""),
    [error, setError] = useState(false),
    filename = modules[id] + ".ts";
  return (
    <details
      className="panel lesson-notes"
      onToggle={async (e) => {
        if (!e.currentTarget.open || source) return;
        try {
          setSource(String(await files["../domain/" + filename]()));
        } catch {
          setError(true);
        }
      }}
    >
      <summary>Production source · {filename}</summary>
      <p>Domain implementation · {cases[id]} · tests/unit/algorithms.test.ts</p>
      {error ? (
        <p>Source could not load. Reopen this section to retry.</p>
      ) : (
        <pre className="source-code">
          <code>{source || "Loading source…"}</code>
        </pre>
      )}
    </details>
  );
}
