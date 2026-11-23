import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 35000,
  fullyParallel: false,
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:" + (process.env.MAZE_TEST_PORT ?? "4184"),
    viewport: { width: 1512, height: 715 },
    trace: "retain-on-failure",
    launchOptions: { timeout: 20000 },
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
  ],
  reporter: [
    ["list"],
    ["json", { outputFile: "evidence/browser-results.json" }],
  ],
  globalSetup: "./tests/setup/preview.ts",
});
