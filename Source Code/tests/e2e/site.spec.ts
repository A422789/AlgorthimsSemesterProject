import { test, expect } from "@playwright/test";
test("studio, responsive canvas, ten distinct lessons and evidence", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Pathfinding studio" }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible();
  if (info.project.name === "chromium")
    await page.screenshot({
      path: info.outputPath("studio-desktop.png"),
      fullPage: true,
    });
  await page.getByRole("button", { name: "Reset trace" }).click();
  await page.getByRole("button", { name: "Step", exact: true }).click();
  if (info.project.name === "chromium")
    await page.screenshot({ path: info.outputPath("studio-step.png") });
  await page.getByRole("button", { name: "Hide HUD" }).click();
  await expect(page.getByRole("button", { name: "Show HUD" })).toBeVisible();
  for (const width of [1024, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      )
      .toBe(true);
    if (info.project.name === "chromium")
      await page.screenshot({
        path: info.outputPath("studio-" + width + ".png"),
        fullPage: true,
      });
  }
  for (const id of [
    "bfs",
    "dijkstra",
    "astar",
    "dfs",
    "greedy",
    "minimax",
    "random",
    "shuffle",
    "collision",
    "hash",
  ]) {
    await page.goto("/lab/" + id);
    await expect(page.locator("canvas,figure")).toBeVisible();
    await page.getByRole("button", { name: "Reset trace" }).click();
    await page.getByRole("button", { name: "Step", exact: true }).click();
  }
  expect(errors).toEqual([]);
  await page.goto("/lab/bfs");
  await page.getByText(/Production source · search.ts/).click();
  await expect(page.locator(".source-code")).toContainText(
    "export function search",
  );
});
test("keyboard game, planner switch, isolation, restart and storage", async ({
  page,
}, info) => {
  await page.goto("/play");
  await expect(page.getByLabel("Capture ghost").locator("option")).toHaveCount(
    4,
  );
  const board = page.getByLabel("Playable maze.", { exact: false });
  await expect
    .poll(() =>
      board.evaluate((canvas: HTMLCanvasElement) => {
        const gateX = Math.floor(canvas.width / 2);
        const gateY = Math.floor((8.5 * canvas.height) / 21);
        return Array.from(
          canvas.getContext("2d")!.getImageData(gateX, gateY, 1, 1).data,
        );
      }),
    )
    .toEqual([255, 193, 223, 255]);
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("status")).toHaveText(/PLAYING/);
  await expect
    .poll(async () =>
      Number(await page.locator(".hud-stat strong").first().textContent()),
    )
    .toBeGreaterThan(0);
  await page.keyboard.press("p");
  await expect(page.getByRole("status")).toHaveText(/PAUSED/);
  const saved = await page.locator(".game-hud").innerText();
  await page.getByLabel("Pathfinding strategy").selectOption("astar");
  await page.getByLabel("Greedy food hint").check();
  await page.getByLabel("Tactical Minimax").check();
  await page.getByLabel("Ghost target lines", { exact: true }).check();
  expect(await page.locator(".game-hud").innerText()).toBe(saved);
  if (info.project.name === "chromium")
    await page.screenshot({ path: info.outputPath("arcade.png") });
  await page.getByRole("button", { name: "Compare this chase" }).click();
  await expect(page.getByLabel("Fixture")).toHaveValue("Captured chase");
  await page.getByRole("link", { name: "Arcade", exact: true }).click();
  expect(await page.locator(".game-hud").innerText()).toBe(saved);
  await page.getByRole("button", { name: "Restart run" }).click();
  await page.getByRole("button", { name: "Confirm restart" }).click();
  await expect(page.getByRole("status")).toHaveText(/READY/);
  await page.goto("/settings");
  await expect(page.getByLabel("Show ghost target lines")).toBeChecked();
  await page.reload();
  await expect(page.getByLabel("Show ghost target lines")).toBeChecked();
  await page.goto("/play");
  expect(
    Number(await page.locator(".hud-stat strong").nth(1).textContent()),
  ).toBeGreaterThan(0);
});
test("arcade sound can be muted and a reset clears the saved run", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when?: number) {
      const root = document.documentElement;
      root.dataset.arcadeTones = String(
        Number(root.dataset.arcadeTones ?? 0) + 1,
      );
      return start.call(this, when);
    };
  });
  await page.goto("/play");
  const root = page.locator("html");
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(root).toHaveAttribute("data-arcade-tones", "1");
  await page.waitForTimeout(600);
  await expect(root).toHaveAttribute("data-arcade-tones", "1");
  await page.keyboard.press("ArrowLeft");
  await expect
    .poll(async () => Number(await root.getAttribute("data-arcade-tones")))
    .toBeGreaterThan(1);
  await page.getByRole("button", { name: "Mute", exact: true }).click();
  const mutedCount = await root.getAttribute("data-arcade-tones");
  const score = page.locator(".hud-stat strong").first();
  const beforeMuteScore = Number(await score.textContent());
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(async () => Number(await score.textContent()))
    .toBeGreaterThan(beforeMuteScore);
  await expect(root).toHaveAttribute("data-arcade-tones", mutedCount!);
  await page.reload();
  await expect(page.getByRole("button", { name: "Unmute" })).toBeVisible();
  await expect(page.locator(".hud-stat strong").nth(1)).not.toHaveText("0");
  await page.getByRole("button", { name: "Reset saved data" }).click();
  await page.getByRole("button", { name: "Reset and restart" }).click();
  await expect(page.getByText("Level 1 / 5", { exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("READY");
  await expect(page.locator(".hud-stat strong").nth(1)).toHaveText("0");
  await expect(
    page.getByRole("button", { name: "Mute", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => [
      localStorage.getItem("pacman.highscore.v1"),
      localStorage.getItem("maze.settings.v1"),
    ]),
  ).toEqual([null, null]);
});
test("planner comparison works and the removed experiments page is unreachable", async ({
  page,
}, info) => {
  await page.goto("/compare");
  await page
    .getByLabel("Fixture")
    .selectOption({ label: "Disconnected rooms" });
  await expect(page.getByText(/^No path ·/)).toHaveCount(3);
  if (info.project.name === "chromium")
    await page.screenshot({ path: info.outputPath("no-path.png") });
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect(page.locator('canvas[aria-label*=", step 1 of "]')).toHaveCount(
    3,
  );
  await page.getByText("Time and space complexity", { exact: true }).click();
  await expect(
    page.getByText(/O\(V \+ E\) time and O\(V\) space/),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Experiments", exact: true }),
  ).toHaveCount(0);
  await page.goto("/experiment");
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
});
test("presentation mode is removed and the PowerPoint deck opens in Documentation", async ({
  page,
}) => {
  await page.goto("/present");
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Presentation", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Documentation", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Project file" })
    .selectOption("presentation");
  await expect(
    page.getByRole("link", { name: /Download original/ }),
  ).toHaveAttribute("href", /\.pptx$/);
  await expect(page.locator(".document-reader img")).toHaveCount(7);
});
