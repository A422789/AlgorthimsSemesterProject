import { describe, it, expect } from "vitest";
import { cardFrames, collisionFrames } from "../../src/application/cardDemos";
import { cardOrder } from "../../src/presentation/cardLessons";
describe("learning card examples", () => {
  it("replays every diagram from the same input and gives every mark a unique identifier", () => {
    for (const id of cardOrder) {
      const frames = cardFrames(id, 71584);
      expect(cardFrames(id, 71584)).toEqual(frames);
      for (const frame of frames) {
        const ids = new Set(frame.marks.map((m) => m.id));
        expect(ids.size).toBe(frame.marks.length);
        for (const line of frame.lines ?? []) {
          expect(ids.has(line.from) && ids.has(line.to)).toBe(true);
        }
      }
    }
  });
  it("demonstrates the local-choice counterexample and the MAX/MIN result", () => {
    expect(cardFrames("greedy", 1).at(-1)?.readout).toContain("11");
    const tree = cardFrames("minimax", 1).at(-1)!;
    expect(
      tree.marks.filter((n) => n.tone === "path").map((n) => n.label),
    ).toEqual(["5", "5", "5"]);
  });
  it("records four legal Fisher–Yates swaps with five fixed unique letters and a replayable seed", () => {
    const frames = cardFrames("shuffle", 71584);
    expect(frames).toHaveLength(9);
    expect(frames.at(-1)!.marks.every((m) => m.tone === "done")).toBe(true);
    expect(
      frames
        .at(-1)!
        .marks.map((m) => m.label)
        .sort(),
    ).toEqual(["A", "B", "C", "D", "E"]);
    expect(cardFrames("shuffle", 1)).not.toEqual(frames);
  });
  it("resolves a wall, a single pickup and a ghost on real directional inputs", () => {
    const frames = collisionFrames(["←", "→", "←", "→", "→", "→"]);
    expect(frames[2].caption).toContain("blocked");
    expect(frames[4].readout).toContain("10");
    expect(frames.at(-1)?.readout).toMatch(/10.*Ghost contact/);
  });
  it("changes a state fingerprint when its editable score changes", () => {
    const original = cardFrames("hash", 1, 0).at(-1)!;
    const updated = cardFrames("hash", 1, 17).at(-1)!;
    expect(updated.readout).not.toBe(original.readout);
    expect(JSON.parse(updated.code!).score).toBe(17);
  });
});
