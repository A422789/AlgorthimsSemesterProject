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
      path: "evidence/studio-desktop.png",
      fullPage: true,
    });
  await page.getByRole("button", { name: "Reset trace" }).click();
  await page.getByRole("button", { name: "Step", exact: true }).click();
  if (info.project.name === "chromium")
    await page.screenshot({ path: "evidence/studio-step.png" });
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
        path: "evidence/studio-" + width + ".png",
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
  expect(await page.locator(".game-hud").innerText()).toBe(saved);
  if (info.project.name === "chromium")
    await page.screenshot({ path: "evidence/arcade.png" });
  await page.getByRole("button", { name: "Compare this chase" }).click();
  await expect(page.getByLabel("Fixture")).toHaveValue("Captured chase");
  await page.getByRole("link", { name: "Arcade", exact: true }).click();
  expect(await page.locator(".game-hud").innerText()).toBe(saved);
  await page.getByRole("button", { name: "Restart run" }).click();
  await page.getByRole("button", { name: "Confirm restart" }).click();
  await expect(page.getByRole("status")).toHaveText(/READY/);
  await page.goto("/settings");
  await page.getByLabel("Show ghost routes").check();
  await page.reload();
  await expect(page.getByLabel("Show ghost routes")).toBeChecked();
  await page.goto("/play");
  expect(
    Number(await page.locator(".hud-stat strong").nth(1).textContent()),
  ).toBeGreaterThan(0);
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
    await page.screenshot({ path: "evidence/no-path.png" });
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
