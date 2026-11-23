import { runTrials } from "../../src/infrastructure/measure";
import { describe, expect, it } from "vitest";
import { presets, scenario, toCsv } from "../../src/application/experiments";
import { makeGraph, type Planner } from "../../src/domain/graph";

const allPlanners: Planner[] = ["bfs", "dijkstra", "astar"];

function weightedFixture() {
  // The four-step route through the second row costs four. The direct route
  // across the top row takes two steps but must enter the high-cost tile.
  const g = makeGraph(["...", "..."], "Hand-calculated detour");
  g.weights[1] = 9;
  return {
    g,
    start: 0,
    goal: 2,
    seed: 71584,
    planners: [...allPlanners],
    trials: 2,
    warmups: 1,
  };
}

function readCsv(text: string): Record<string, string>[] {
  // A parser independent of the export helper checks exactly what users receive.
  const records: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    if (character === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && character === ",") {
      row.push(field);
      field = "";
    } else if (!quoted && (character === "\n" || character === "\r")) {
      if (character === "\r" && text[i + 1] === "\n") i++;
      records.push([...row, field]);
      row = [];
      field = "";
    } else field += character;
  }
  if (field.length || row.length) records.push([...row, field]);
  const [header, ...values] = records;
  return values.map((columns) =>
    Object.fromEntries(header.map((key, i) => [key, columns[i]])),
  );
}

describe("experiment evidence", () => {
  it("recreates the six release fixtures using the same seed and dimensions", () => {
    const expected = [21, 23, 25, 27, 23, 29];
    expected.forEach((size, index) => {
      const preset = presets.find((name) =>
        name.includes("BM-0" + (index + 1)),
      );
      expect(preset).toBeTruthy();
      const a = scenario(preset!, 71584);
      expect(a.g.size).toBe(size);
      expect(a.g.rows).toBe(size);
      expect(a.g.edges[a.start].length).toBeGreaterThan(0);
      expect(a.g.edges[a.goal].length).toBeGreaterThan(0);
      expect(scenario(preset!, 71584)).toEqual(a);
    });
  });

  it("measures each selected planner on an identical input and excludes warm-up rows", async () => {
    const config = weightedFixture();
    const original = JSON.stringify(config);
    const report = await runTrials(config);
    expect(JSON.stringify(config)).toBe(original);
    expect(report.rows).toHaveLength(6);
    for (const algorithm of allPlanners) {
      const rows = report.rows.filter((row) => row.algorithm === algorithm);
      expect(rows).toHaveLength(2);
      for (const row of rows) {
        expect(row.found).toBe(true);
        expect(row.steps).toBe(algorithm === "bfs" ? 2 : 4);
        expect(row.cost).toBe(algorithm === "bfs" ? 10 : 4);
        expect(Number.isFinite(row.runtimeMs)).toBe(true);
        expect(row.runtimeMs).toBeGreaterThanOrEqual(0);
        expect(row.expanded).toBeGreaterThan(0);
        expect(row.batchSize).toBeGreaterThanOrEqual(1);
      }
    }
    const again = await runTrials(config);
    expect(again.inputHash).toBe(report.inputHash);
    const outcomes = (rows: typeof report.rows) =>
      rows.map((row) => [row.algorithm, row.steps, row.cost, row.expanded]);
    expect(outcomes(again.rows)).toEqual(outcomes(report.rows));
  });

  it("exports matching per-trial records in CSV and portable JSON", async () => {
    const cfg = weightedFixture();
    cfg.g.name = 'Weighted, "detour"';
    const report = await runTrials(cfg);
    const parsed = readCsv(toCsv(report));
    expect(parsed).toHaveLength(report.rows.length);
    for (const [index, row] of report.rows.entries()) {
      const csv = parsed[index];
      expect(csv.algorithm).toBe(row.algorithm);
      expect(Number(csv.trial)).toBe(row.trial);
      expect(Number(csv.steps)).toBe(row.steps);
      expect(Number(csv.cost)).toBe(row.cost);
      expect(Number(csv.expanded)).toBe(row.expanded);
      expect(Number(csv.runtimeMs)).toBeCloseTo(row.runtimeMs, 5);
      expect(csv.fixture).toBe(cfg.g.name);
      expect(csv.inputHash).toBe(report.inputHash);
      expect(Number(csv.seed)).toBe(cfg.seed);
    }
    const copy = JSON.parse(JSON.stringify(report));
    expect(copy.rows).toEqual(report.rows);
    expect(copy.config).toEqual(report.config);
    expect(copy.inputHash).toBe(report.inputHash);
  });

  it("derives each summary from raw rows and reports progress at completion", () => {
    const progress: number[] = [];
    const report = runTrials({ ...weightedFixture(), trials: 3 }, (percent) =>
      progress.push(percent),
    );
    expect(progress.at(-1)).toBe(100);
    for (const summary of report.summary) {
      const values = report.rows
        .filter((row) => row.algorithm === summary.algorithm)
        .map((row) => row.runtimeMs)
        .sort((a, b) => a - b);
      expect(summary.min).toBe(values[0]);
      expect(summary.median).toBe(values[1]);
      expect(summary.mean).toBeCloseTo(
        values.reduce((sum, value) => sum + value, 0) / 3,
      );
      expect(summary.p95).toBe(values[2]);
      expect(summary.max).toBe(values[2]);
    }
    expect(report.environment.trace).toBe(false);
    expect(report.environment.memory).toBe("unavailable");
  });

  it("distinguishes a disconnected scenario from an invalid input", async () => {
    const cfg = weightedFixture();
    cfg.g = makeGraph(["..#.."], "Two components");
    cfg.start = 0;
    cfg.goal = 4;
    const report = await runTrials(cfg);
    expect(
      report.rows.every(
        (row) => !row.found && row.cost === null && row.steps === null,
      ),
    ).toBe(true);
    const invalid = { ...cfg, seed: -1 };
    await expect(async () => runTrials(invalid)).rejects.toThrow();
    await expect(async () =>
      runTrials({ ...cfg, trials: 100_000 }),
    ).rejects.toThrow();
    cfg.g.weights[0] = -1;
    await expect(async () => runTrials(cfg)).rejects.toThrow();
  });
});
