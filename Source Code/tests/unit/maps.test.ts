import { describe, expect, it } from "vitest";
import { fixedMaps, levelAnchors } from "../../src/config/fixedMaps";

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
