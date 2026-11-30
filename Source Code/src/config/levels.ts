import { arcadeHouse, fixedArcadeRows, spaceDfsWalls } from "./arcadeMaps";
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
    spawnRow = size - 4,
    spawnCol = Math.floor(size / 2),
    spawn = spawnRow * size + spawnCol,
    name = levelNames[level - 1],
    generated = level === 3 || level === 5;
  const { gate, exit, inside, reserved, ring, starts, center } =
    arcadeHouse(size);
  const spawnArea = new Set<number>();
  for (let row = spawnRow - 1; row <= spawnRow + 1; row++)
    for (let col = spawnCol - 1; col <= spawnCol + 1; col++)
      spawnArea.add(row * size + col);

  function build(rows: string[][]) {
    for (const n of reserved)
      rows[Math.floor(n / size)][n % size] = inside.has(n) ? "." : "#";
    for (const n of ring) rows[Math.floor(n / size)][n % size] = ".";
    for (const n of spawnArea) rows[Math.floor(n / size)][n % size] = ".";
    const terrain = makeGraph(
      rows.map((r) => r.join("")),
      name,
    );
    const g = {
      ...terrain,
      open: terrain.open!.map((open, n) => open && !inside.has(n)),
      edges: terrain.edges.map((edges, n) =>
        inside.has(n) ? [] : edges.filter((v) => !inside.has(v)),
      ),
    };
    const valid = distances(g, spawn);
    if (g.open.some((open, n) => open && valid[n] < 0)) return;
    const returning = {
      ...terrain,
      edges: terrain.edges.map((edges, n) =>
        n === gate ? edges.filter((v) => v !== exit) : edges,
      ),
    };
    const leaving = {
      ...terrain,
      open: terrain.open!.map((_, n) => inside.has(n) || n === exit),
      edges: terrain.edges.map((edges, n) => (inside.has(n) ? edges : [])),
    };
    const stationary = {
      ...leaving,
      edges: terrain.edges.map(() => []),
    };
    if (
      starts.some((start) => distances(leaving, start)[exit] < 0) ||
      starts.some((start) => distances(returning, exit)[start] < 0)
    )
      return;
    return { g, pen: { gate, exit, terrain, returning, leaving, stationary } };
  }

  let board: ReturnType<typeof build>;
  let effectiveSeed = seed;
  if (generated) {
    const protectedTiles = new Set([...reserved, ...ring, ...spawnArea]);
    for (let attempt = 0; attempt < 3; attempt++) {
      effectiveSeed = (seed + attempt) >>> 0;
      board = build(
        spaceDfsWalls(
          carve(size, effectiveSeed, undefined, reserved),
          protectedTiles,
        ),
      );
      if (board) break;
    }
  }
  const fallback = generated && !board;
  board ??= build(fixedArcadeRows(size));
  if (!board) throw new Error("Disconnected arcade layout for level " + level);
  const { g } = board;
  const eligible = g.edges.flatMap((e, n) =>
    e.length && !spawnArea.has(n) ? [n] : [],
  );
  const place = new Rng(seed ^ 0x1ab12),
    count = [4, 4, 3 + place.int(2), 3, 2 + place.int(2)][level - 1];
  const power = new Set(shuffle(eligible, place).slice(0, count));
  return {
    ...board,
    spawn,
    house: center,
    starts,
    power,
    pellets: new Set(eligible.filter((v) => !power.has(v))),
    effectiveSeed,
    fallback,
  };
}
