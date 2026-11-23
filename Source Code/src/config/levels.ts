import { fixedMaps, levelAnchors } from "./fixedMaps";
import { Rng, distances, makeGraph, shuffle } from "../domain/graph";
import { carve } from "../domain/behaviors";
export const levelNames = [
  "Training",
  "Classic",
  "Random maze",
  "Pathfinding lab",
  "Final challenge",
];
export function levelData(level: number, seed: number) {
  const size = 19 + 2 * level,
    anchors = levelAnchors(size),
    id = (p: { row: number; col: number }) => p.row * size + p.col;
  const blocked = new Set(anchors.protectedTiles.map(id)),
    spawn = id(anchors.player),
    house = id(anchors.house);
  let g = makeGraph(fixedMaps[size], levelNames[level - 1], level === 2),
    effectiveSeed = seed,
    fallback = false;
  if (level === 3 || level === 5) {
    fallback = true;
    for (let attempt = 0; attempt < 3; attempt++) {
      effectiveSeed = (seed + attempt) >>> 0;
      const rows = carve(size, effectiveSeed).map((r) => r.split(""));
      for (const p of anchors.protectedTiles) rows[p.row][p.col] = ".";
      const candidate = makeGraph(
          rows.map((r) => r.join("")),
          levelNames[level - 1],
        ),
        d = distances(candidate, spawn);
      if (candidate.edges.every((e, n) => !e.length || d[n] >= 0)) {
        g = candidate;
        fallback = false;
        break;
      }
    }
  }
  const eligible = g.edges.flatMap((e, n) =>
    e.length && !blocked.has(n) ? [n] : [],
  );
  const place = new Rng(seed ^ 0x1ab12),
    count = [4, 4, 3 + place.int(2), 3, 2 + place.int(2)][level - 1];
  const power = new Set(shuffle(eligible, place).slice(0, count));
  return {
    g,
    spawn,
    house,
    starts: anchors.ghosts.slice(0, level === 1 ? 2 : 4).map(id),
    power,
    pellets: new Set(eligible.filter((v) => !power.has(v))),
    effectiveSeed,
    fallback,
  };
}
