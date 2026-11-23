import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { cpus, platform, release, totalmem } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build, preview } from "vite";

const root = fileURLToPath(new URL("../", import.meta.url));
const buildDir = path.join(root, "dist");
const started = new Date();
const runDir = path.join(
  root,
  "results",
  started.toISOString().replace(/[:.]/g, "-"),
);
const seed = 71584;
const trials = 30;
const warmups = 10;

async function buildFingerprint() {
  const digest = createHash("sha256");
  const files = await readdir(buildDir, {
    recursive: true,
    withFileTypes: true,
  });
  const names = files
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(buildDir, path.join(entry.parentPath, entry.name)),
    )
    .sort();
  for (const name of names) {
    digest.update(name.split(path.sep).join("/")).update("\0");
    digest.update(await readFile(path.join(buildDir, name))).update("\0");
  }
  return digest.digest("hex");
}

async function openPreview() {
  const existing = "http://127.0.0.1:4173";
  const index = await readFile(path.join(buildDir, "index.html"), "utf8");
  try {
    const response = await fetch(existing, {
      signal: AbortSignal.timeout(1000),
    });
    if (response.ok && (await response.text()) === index)
      return { url: existing };
  } catch {
    // A dedicated local preview will serve this build if no matching one is running.
  }
  const server = await preview({
    root,
    configFile: false,
    logLevel: "error",
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  const address = server.httpServer.address();
  assert(
    address && typeof address === "object",
    "Preview did not bind a local port",
  );
  return { url: "http://127.0.0.1:" + address.port, server };
}

async function openBrowser() {
  const choices = [{}, { channel: "msedge" }, { channel: "chrome" }];
  const errors = [];
  for (const choice of choices) {
    try {
      return await chromium.launch({ ...choice, headless: true });
    } catch (error) {
      errors.push(error);
    }
  }
  throw new AggregateError(
    errors,
    "No local Chromium browser could launch. Run npx playwright install chromium.",
  );
}

async function bundleWorker() {
  const result = await build({
    root,
    configLoader: "runner",
    logLevel: "error",
    publicDir: false,
    build: {
      write: false,
      lib: {
        entry: path.join(root, "src/infrastructure/benchmark.worker.ts"),
        formats: ["iife"],
        name: "BenchmarkWorker",
      },
    },
  });
  const output = Array.isArray(result) ? result[0].output : result.output;
  return output.find((entry) => entry.type === "chunk" && entry.isEntry).code;
}

async function measureFixture(page, workerUrl, presetIndex) {
  return page.evaluate(
    ({ workerUrl, config }) =>
      new Promise((resolve, reject) => {
        const worker = new Worker(workerUrl);
        const timeout = setTimeout(() => {
          worker.terminate();
          reject(new Error("Benchmark worker timed out"));
        }, 30000);
        worker.onmessage = ({ data }) => {
          clearTimeout(timeout);
          worker.terminate();
          if (data.error) reject(new Error(data.error));
          else resolve(data);
        };
        worker.onerror = (event) => {
          clearTimeout(timeout);
          worker.terminate();
          reject(new Error(event.message));
        };
        worker.postMessage(config);
      }),
    { workerUrl, config: { presetIndex, seed, trials, warmups } },
  );
}

async function frameSample(page, job) {
  return page.evaluate(
    async ({ job }) => {
      const intervals = [];
      const inputToFrame = [];
      let previousFrame;
      let workerRuns = 0;
      let workerError = null;
      let worker;
      let keepRunning = true;
      const startMs = performance.now();
      if (job) {
        worker = new Worker(job.workerUrl, { type: "module" });
        worker.onmessage = ({ data }) => {
          if (data.error) workerError = String(data.error);
          if (!data.report) return;
          workerRuns++;
          if (keepRunning) worker.postMessage(job.config);
        };
        worker.onerror = (event) => {
          workerError = event.message;
        };
        worker.postMessage(job.config);
      }
      const onKey = (event) => {
        if (!event.key.startsWith("Arrow")) return;
        const start = performance.now();
        requestAnimationFrame(() =>
          inputToFrame.push(performance.now() - start),
        );
      };
      document.addEventListener("keydown", onKey);
      try {
        await new Promise((resolve) => {
          function onFrame(time) {
            if (previousFrame !== undefined)
              intervals.push(time - previousFrame);
            previousFrame = time;
            if (time - startMs < 2500) requestAnimationFrame(onFrame);
            else resolve();
          }
          requestAnimationFrame(onFrame);
        });
      } finally {
        keepRunning = false;
        worker?.terminate();
        document.removeEventListener("keydown", onKey);
      }
      intervals.sort((a, b) => a - b);
      const percentile = (fraction) =>
        intervals[Math.max(0, Math.ceil(intervals.length * fraction) - 1)];
      const medianFrameMs = percentile(0.5);
      return {
        durationMs: performance.now() - startMs,
        framesSampled: intervals.length,
        medianFrameMs,
        p95FrameMs: percentile(0.95),
        medianFps: 1000 / medianFrameMs,
        keydownToNextFrameCallbackMs: inputToFrame,
        completedConcurrentWorkerJobs: workerRuns,
        workerError,
        visibility: document.visibilityState,
        viewport: { width: innerWidth, height: innerHeight, devicePixelRatio },
      };
    },
    { job },
  );
}

async function profileGame(page, workerUrl, stressConfig) {
  await page.bringToFront();
  await page.locator("canvas").first().waitFor();
  await page.keyboard.press("Enter");
  const sample = async (job) => {
    const pending = frameSample(page, job);
    await page.waitForTimeout(350);
    for (const direction of ["ArrowLeft", "ArrowUp", "ArrowRight"]) {
      await page.keyboard.press(direction);
      await page.waitForTimeout(150);
    }
    const result = await pending;
    assert(
      result.framesSampled > 1 && result.visibility === "visible",
      "Gameplay frame sampling unavailable",
    );
    assert.equal(result.workerError, null);
    if (job)
      assert(
        result.completedConcurrentWorkerJobs > 0,
        "BM-06 worker task did not finish during frame sampling",
      );
    return result;
  };
  const baseline = await sample(null);
  const stress = await sample({ workerUrl, config: stressConfig });
  return {
    method:
      "2.5-second requestAnimationFrame windows on the visible gameplay page. Headless browser frame cadence includes browser scheduling. Keydown to next frame callback is an input responsiveness proxy, not a physical display latency measurement.",
    workload:
      "The stress window repeats the genuine BM-06 configuration on the same production benchmark worker bundle.",
    baseline,
    stress,
  };
}

async function capture() {
  const fingerprint = await buildFingerprint();
  const { url, server } = await openPreview();
  let browser;
  try {
    browser = await openBrowser();
    const context = await browser.newContext({
      viewport: { width: 1512, height: 715 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    await page.goto(url + "/play");
    const workerCode = await bundleWorker();
    const workerUrl = await page.evaluate(
      (code) =>
        URL.createObjectURL(new Blob([code], { type: "text/javascript" })),
      workerCode,
    );
    await mkdir(runDir, { recursive: true });
    const completed = [];
    let stressConfig;
    for (let i = 0; i < 6; i++) {
      const id = "BM-0" + (i + 1);
      const { report, csv } = await measureFixture(page, workerUrl, i);
      assert.equal(report.config.seed, seed);
      assert(
        report.config.g.name.includes(id),
        "Exported fixture did not match selection",
      );
      assert.equal(report.config.trials, trials);
      assert(report.config.warmups >= warmups, "Too few warm-up calls");
      assert.deepEqual([...report.config.planners].sort(), [
        "astar",
        "bfs",
        "dijkstra",
      ]);
      assert.equal(report.rows.length, trials * report.config.planners.length);
      assert.equal(report.environment.context, "web worker");
      assert(report.inputHash, "Missing frozen input fingerprint");
      if (id === "BM-06") stressConfig = report.config;
      await writeFile(
        path.join(runDir, id + ".json"),
        JSON.stringify(report, null, 2) + "\n",
      );
      await writeFile(path.join(runDir, id + ".csv"), csv);
      assert.equal(csv.trim().split(/\r?\n/).length, report.rows.length + 1);
      completed.push({
        fixture: id,
        label: report.config.g.name,
        seed,
        inputHash: report.inputHash,
        trialsPerPlanner: trials,
        warmupsPerPlanner: report.config.warmups,
        rows: report.rows.length,
        json: id + ".json",
        csv: id + ".csv",
      });
      console.log(
        id,
        report.rows.length,
        "timed rows, input",
        report.inputHash,
      );
    }

    const profile = await profileGame(page, workerUrl, stressConfig);
    await page.evaluate((url) => URL.revokeObjectURL(url), workerUrl);
    await writeFile(
      path.join(runDir, "profile.json"),
      JSON.stringify(profile, null, 2) + "\n",
    );
    const manifest = {
      status: "complete",
      startedUTC: started.toISOString(),
      completedUTC: new Date().toISOString(),
      buildSHA256: fingerprint,
      workerSHA256: createHash("sha256").update(workerCode).digest("hex"),
      browser: browser.version(),
      system: {
        platform: platform(),
        release: release(),
        cpu: cpus()[0]?.model,
        logicalCores: cpus().length,
        systemMemoryGiB: Math.round(totalmem() / 2 ** 30),
      },
      seed,
      measurement:
        "Local production SPA, dedicated browser worker, trace disabled.",
      browserHeapMemory: null,
      frameProfile: "profile.json",
      fixtures: completed,
    };
    await writeFile(
      path.join(runDir, "manifest.json"),
      JSON.stringify(manifest, null, 2) + "\n",
    );
    const notes = [
      "# Browser benchmark evidence",
      "",
      "The command-line runner measured the six fixtures in a dedicated Chromium worker and wrote the resulting JSON and CSV files. The manifest identifies both the gameplay build and the benchmark worker.",
      "",
      "## Reproduction",
      "",
      "From the application folder run `npm ci`, `npm run build` and `npm run benchmark`. The runner reuses a matching localhost preview or starts and closes one for the measurement.",
      "",
      "## Measurements",
      "",
      "Each fixture uses seed " +
        seed +
        ", three planners, at least " +
        warmups +
        " untimed warm-ups and " +
        trials +
        " recorded trials per planner. Inspect manifest.json for the build fingerprint, observation time and host profile. Each fixture JSON includes its frozen input, raw trial rows and runtime summary. CSV contains the tabular rows.",
      "",
      "Reproduced paths, costs and counters can be compared directly under identical input. Runtime in milliseconds depends on the host, browser, warm-up and nearby workloads. Browser heap use was unavailable. System memory in the manifest describes the device capacity.",
      "",
      "profile.json reports observed frame cadence and input-to-RAF samples on the game page, first on its own and then while the BM-06 worker executes. These observations describe this headless browser session.",
    ].join("\n");
    await writeFile(path.join(runDir, "README.md"), notes + "\n");
    console.log("Benchmark evidence:", path.relative(root, runDir));
  } finally {
    await browser?.close();
    if (server) {
      server.httpServer.closeAllConnections();
      await new Promise((resolve, reject) =>
        server.httpServer.close((error) => (error ? reject(error) : resolve())),
      );
    }
  }
}

try {
  await capture();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
