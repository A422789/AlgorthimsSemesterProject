// Replay the captured directional inputs using the same simulation as the arcade.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";

const evidence = JSON.parse(
  await readFile(new URL("../evidence/campaign.json", import.meta.url), "utf8"),
);
const directions = { U: [0, -1], L: [-1, 0], D: [0, 1], R: [1, 0] };
const server = await createServer({
  configFile: false,
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, watch: null, hmr: false },
});

try {
  const { Game } = await server.ssrLoadModule("/src/domain/game.ts");
  const { levelData } = await server.ssrLoadModule("/src/config/levels.ts");
  const game = new Game(evidence.seed, levelData);
  assert.equal(evidence.levels.length, 5);
  for (const record of evidence.levels) {
    assert.equal(game.level, record.level);
    game.play();
    for (const turn of record.turns) {
      assert.equal(game.phase, "playing");
      const direction = directions[turn];
      assert.ok(direction, "Unknown direction in the recording");
      const origin = game.player.at;
      assert.notEqual(game.direction(origin, ...direction), origin);
      game.turn(...direction);
      do {
        game.step();
      } while (game.phase === "playing" && game.player.at === origin);
    }
    assert.equal(game.phase, record.level === 5 ? "won" : "level complete");
    assert.equal(game.tick, record.tick);
    assert.equal(game.score, record.score);
    assert.equal(game.lives, record.lives);
    console.log("Level %d cleared. Score %d. Lives %d.", game.level, game.score, game.lives);
    if (record.level < 5) game.advance();
  }
  assert.equal(game.fingerprint(), evidence.finalHash);
  console.log("Verified five-level victory:", evidence.finalHash);
} finally {
  await server.close();
}
