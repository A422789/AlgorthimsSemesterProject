import { runTrials } from "./measure";
import {
  presets,
  scenario,
  toCsv,
  type Config,
} from "../application/experiments";

type FixtureRequest = Pick<Config, "seed" | "trials" | "warmups"> & {
  presetIndex: number;
};

self.onmessage = ({ data }: MessageEvent<FixtureRequest | Config>) => {
  try {
    if ("g" in data) {
      self.postMessage({ report: runTrials(data) });
      return;
    }
    const { presetIndex, seed, trials, warmups } = data;
    const report = runTrials({
      ...scenario(presets[presetIndex], seed),
      seed,
      trials,
      warmups,
      planners: ["bfs", "dijkstra", "astar"],
    });
    self.postMessage({ report, csv: toCsv(report) });
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) });
  }
};
