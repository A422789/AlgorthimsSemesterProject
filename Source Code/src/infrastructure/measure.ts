import { measureTrials, type Config } from "../application/experiments";
export function runTrials(
  config: Config,
  progress?: (percent: number) => void,
) {
  const sampleStart = performance.now();
  let last = sampleStart,
    minTick = Infinity;
  for (let i = 0; i < 20000 && performance.now() - sampleStart < 4; i++) {
    const t = performance.now();
    if (t > last) minTick = Math.min(minTick, t - last);
    last = t;
  }
  const environment = {
    browser: typeof navigator === "undefined" ? "Node" : navigator.userAgent,
    cores:
      typeof navigator === "undefined" ? null : navigator.hardwareConcurrency,
    context:
      typeof document !== "undefined"
        ? "main thread"
        : typeof self !== "undefined"
          ? "web worker"
          : "headless runner",
    version: "1.0.0",
    sourceRevision: __SOURCE_REVISION__,
    algorithmVersion: "search-v1",
    generatorVersion: "dfs-v1",
    tieOrder: "up,left,down,right",
    utc: new Date().toISOString(),
    memory: "unavailable",
    timer: "performance.now",
    clockResolutionMs: Number.isFinite(minTick) ? minTick : null,
    trace: false,
  };
  return measureTrials(config, () => performance.now(), environment, progress);
}
