// Each entry describes wall blocks on the left half of an original arcade map.
// Blocks are mirrored across the central column, then the common house is fitted.
type Block = readonly [
  top: number,
  bottom: number,
  left: number,
  right: number,
  mask?: readonly string[],
];

const tee = ["###", ".#."];
const elbow = ["#..", "#..", "###"];
const shortElbow = ["#.", "#.", "##"];
const centeredTee = ["##", ".#"];

const blocks: Record<number, readonly Block[]> = {
  21: [
    [2, 3, 2, 4],
    [2, 3, 6, 7],
    [2, 4, 10, 10],
    [5, 6, 2, 3],
    [5, 6, 5, 7],
    [8, 10, 2, 3, shortElbow],
    [8, 11, 5, 5],
    [12, 13, 2, 3],
    [13, 14, 5, 7, tee],
    [14, 15, 9, 10, centeredTee],
    [16, 17, 2, 4],
    [16, 18, 6, 7],
  ],
  23: [
    [2, 4, 2, 3],
    [2, 3, 5, 7],
    [2, 3, 9, 9],
    [2, 5, 11, 11],
    [6, 7, 2, 4],
    [5, 6, 6, 8],
    [7, 7, 10, 11],
    [9, 11, 2, 4, elbow],
    [9, 11, 6, 6],
    [13, 14, 2, 3],
    [13, 15, 5, 6, shortElbow],
    [15, 16, 8, 9],
    [14, 15, 11, 11],
    [16, 18, 2, 3],
    [17, 19, 5, 6],
    [18, 20, 8, 8],
    [20, 20, 2, 3],
  ],
  27: [
    [2, 4, 2, 4],
    [2, 3, 6, 8],
    [2, 4, 10, 11],
    [2, 5, 13, 13],
    [6, 8, 2, 3],
    [6, 7, 5, 7, tee],
    [6, 8, 9, 9],
    [6, 8, 11, 11],
    [7, 9, 13, 13],
    [10, 12, 2, 4, elbow],
    [9, 11, 6, 7],
    [13, 15, 6, 8],
    [14, 16, 2, 4],
    [17, 19, 6, 8, elbow],
    [17, 18, 10, 11],
    [16, 19, 13, 13],
    [18, 20, 2, 4],
    [22, 24, 2, 4],
    [21, 23, 6, 7],
    [21, 24, 9, 9],
    [20, 20, 11, 11],
    [22, 24, 11, 11],
  ],
};

export function fixedArcadeRows(size: number) {
  const rows = Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, col) =>
      row === 0 || col === 0 || row === size - 1 || col === size - 1
        ? "#"
        : ".",
    ),
  );
  // Procedural recovery boards reuse the layout one size down with an extra
  // corridor around it. Their house and spawn still use the full dimensions.
  const inset = blocks[size] ? 0 : 1;
  for (const [top, bottom, left, right, mask] of blocks[size - 2 * inset]) {
    for (let row = top + inset; row <= bottom + inset; row++) {
      for (let col = left + inset; col <= right + inset; col++) {
        if (mask?.[row - top - inset][col - left - inset] === ".") continue;
        rows[row][col] = "#";
        rows[row][size - 1 - col] = "#";
      }
    }
  }
  return rows;
}

export function arcadeHouse(size: number) {
  const middle = Math.floor(size / 2);
  const index = (row: number, col: number) => row * size + col;
  const gate = index(middle - 2, middle);
  const exit = gate - size;
  const reserved = new Set<number>();
  const inside = new Set([gate]);
  const ring: number[] = [];
  for (let dy = -3; dy <= 2; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const n = index(middle + dy, middle + dx);
      if (dy === -3 || dy === 2 || Math.abs(dx) === 4) ring.push(n);
      else reserved.add(n);
      if ((dy === -1 || dy === 0) && Math.abs(dx) < 3) inside.add(n);
    }
  }
  const starts = [-2, -1, 1, 2].map((dx) => index(middle, middle + dx));
  return {
    gate,
    exit,
    reserved,
    inside,
    ring,
    starts,
    center: index(middle, middle),
  };
}

const islandShapes = [
  tee,
  [".#.", "###"],
  ["#.", "##", "#."],
  [".#", "##", ".#"],
  ["####"],
  ["#", "#", "#", "#"],
  ["###"],
  ["#", "#", "#"],
  ["##", "#."],
  ["##", ".#"],
  ["#.", "##"],
  [".#", "##"],
  ["##"],
  ["#", "#"],
  ["#"],
].map((mask) => ({
  height: mask.length,
  width: mask[0].length,
  cells: mask.flatMap((line, row) =>
    Array.from(line, (cell, col) => ({ row, col, wall: cell === "#" })),
  ),
}));

export function spaceDfsWalls(
  rows: readonly string[],
  protectedTiles: ReadonlySet<number>,
) {
  const size = rows.length;
  const spaced = rows.map((line, y) =>
    Array.from(line, (_, x) =>
      x === 0 || y === 0 || x === size - 1 || y === size - 1 ? "#" : ".",
    ),
  );
  const unavailable = new Set(protectedTiles);
  // Keep compact shapes from the DFS walls with a walkable tile on all sides.
  for (const { height, width, cells } of islandShapes) {
    for (let y = 2; y + height <= size - 2; y++) {
      for (let x = 2; x + width <= size - 2; x++) {
        if (
          cells.some(
            ({ row, col, wall }) =>
              unavailable.has((y + row) * size + x + col) ||
              (wall && rows[y + row][x + col] !== "#"),
          )
        )
          continue;
        for (const { row, col, wall } of cells)
          if (wall) spaced[y + row][x + col] = "#";
        for (let row = y - 1; row <= y + height; row++)
          for (let col = x - 1; col <= x + width; col++)
            unavailable.add(row * size + col);
      }
    }
  }
  return spaced;
}
