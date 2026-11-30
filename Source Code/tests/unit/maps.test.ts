import { describe, expect, it } from "vitest";
import { fixedMaps, levelAnchors } from "../../src/config/fixedMaps";
import { levelData } from "../../src/config/levels";
import { distances, type Graph } from "../../src/domain/graph";

function expectWalkableLoop(
  { size, edges }: Graph,
  top: number,
  bottom: number,
  left: number,
  right: number,
) {
  const loop: number[] = [];
  for (let col = left; col < right; col++) loop.push(top * size + col);
  for (let row = top; row < bottom; row++) loop.push(row * size + right);
  for (let col = right; col > left; col--) loop.push(bottom * size + col);
  for (let row = bottom; row > top; row--) loop.push(row * size + left);
  for (const [i, n] of loop.entries()) {
    const next = loop[(i + 1) % loop.length];
    expect(edges[n], `perimeter edge ${n} → ${next}`).toContain(next);
  }
}

describe.each([1, 2, 3, 4, 5])("arcade level %i", (level) => {
  it("allows a closed walk around each compact interior island and along the outer wall", () => {
    const seeds =
      level === 3 || level === 5
        ? [71584, ...Array.from({ length: 24 }, (_, i) => i)]
        : [71584];
    for (const seed of seeds) {
      const { g, house } = levelData(level, seed);
      const { size } = g;
      expectWalkableLoop(g, 1, size - 2, 1, size - 2);
      const walls = new Set(
        g.open.flatMap((open, n) => {
          const row = Math.floor(n / size);
          const col = n % size;
          return !open && row > 0 && row < size - 1 && col > 0 && col < size - 1
            ? [n]
            : [];
        }),
      );
      for (const first of walls) {
        walls.delete(first);
        const island = [first];
        for (const cell of island)
          for (const neighbor of [cell - size, cell - 1, cell + 1, cell + size])
            if (walls.delete(neighbor)) island.push(neighbor);
        const rows = island.map((n) => Math.floor(n / size));
        const cols = island.map((n) => n % size);
        const top = Math.min(...rows),
          bottom = Math.max(...rows);
        const left = Math.min(...cols),
          right = Math.max(...cols);
        if (!island.includes(house)) {
          expect(island.length).toBeLessThanOrEqual(9);
          expect(Math.max(bottom - top, right - left)).toBeLessThanOrEqual(3);
        }
        expectWalkableLoop(g, top - 1, bottom + 1, left - 1, right + 1);
      }
    }
  });

  it("seals the boundary and isolates the house behind a single top gate", () => {
    const { g, pen, spawn, starts, pellets, power } = levelData(level, 71584);
    const { terrain, gate, exit, returning, leaving } = pen;
    expect(g.size).toBe(19 + 2 * level);
    expect(g.tunnel).toBe(false);
    expect(starts).toHaveLength(4);
    expect(new Set(starts).size).toBe(4);
    const interior = terrain.open!.flatMap((open, i) =>
      open && !g.open![i] ? [i] : [],
    );
    expect(
      interior.flatMap((n) => terrain.edges[n].filter((v) => g.open![v])),
    ).toEqual([exit]);
    expect(exit).toBe(gate - g.size);
    expect(terrain.edges[gate]).toEqual([exit, gate + g.size]);
    expect(returning.edges[gate]).not.toContain(exit);
    expect(leaving.edges[exit]).not.toContain(gate);
    const reachable = distances(g, spawn);
    for (const n of [...pellets, ...power])
      expect(reachable[n]).toBeGreaterThanOrEqual(0);
    for (const n of interior) {
      expect(g.edges[n]).toEqual([]);
      expect(reachable[n]).toBe(-1);
    }
    for (let row = 0; row < g.size; row++) {
      for (let col = 0; col < g.size; col++) {
        const n = row * g.size + col;
        if (row === 0 || row === g.size - 1 || col === 0 || col === g.size - 1)
          expect(terrain.open![n]).toBe(false);
        if (level !== 3 && level !== 5)
          expect(terrain.open![n]).toBe(
            terrain.open![row * g.size + g.size - 1 - col],
          );
      }
    }
  });
});

describe.each([21, 23, 25, 27, 29])(
  "authored square layout with side %i",
  (size) => {
    const map = fixedMaps[size];
    const { player, house, ghosts, protectedTiles, tunnels } =
      levelAnchors(size);

    it("encodes square terrain and a clear spawn area away from the four ghosts", () => {
      expect(map).toHaveLength(size);
      for (const row of map) {
        expect(row).toHaveLength(size);
        expect(row).toMatch(/^[.#]+$/);
      }
      for (const point of [player, house, ...ghosts, ...protectedTiles]) {
        expect(map[point.row][point.col]).toBe(".");
      }
      expect(new Set(ghosts.map(({ row, col }) => row * size + col)).size).toBe(
        4,
      );
      for (const ghost of ghosts) {
        expect(
          Math.abs(player.row - ghost.row) + Math.abs(player.col - ghost.col),
        ).toBeGreaterThanOrEqual(6);
      }
    });

    it("has walkable branching corridors and one connected component even without a wrap", () => {
      const seen = new Set<number>();
      const pending = [player];
      let junctions = 0;
      while (pending.length > 0) {
        const point = pending.pop()!;
        const key = point.row * size + point.col;
        if (seen.has(key)) continue;
        seen.add(key);
        let degree = 0;
        for (const [dr, dc] of [
          [-1, 0],
          [0, -1],
          [1, 0],
          [0, 1],
        ]) {
          const row = point.row + dr;
          const col = point.col + dc;
          if (map[row]?.[col] !== ".") continue;
          degree++;
          if (!seen.has(row * size + col)) pending.push({ row, col });
        }
        if (degree >= 3) junctions++;
      }
      expect(seen.size).toBe(map.join("").split(".").length - 1);
      expect(junctions).toBeGreaterThan(10);
    });

    it("seals its boundary except for the explicitly paired middle-row tunnel in Classic", () => {
      const openBoundary = [];
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          if (row !== 0 && col !== 0 && row !== size - 1 && col !== size - 1)
            continue;
          if (map[row][col] === ".") openBoundary.push({ row, col });
        }
      }
      if (size === 23) {
        expect(openBoundary).toEqual([
          { row: 11, col: 0 },
          { row: 11, col: 22 },
        ]);
        expect(tunnels).toEqual([
          { from: openBoundary[0], to: openBoundary[1] },
          { from: openBoundary[1], to: openBoundary[0] },
        ]);
      } else {
        expect(openBoundary).toHaveLength(0);
        expect(tunnels).toHaveLength(0);
      }
    });
  },
);
