# Browser benchmark evidence

The command-line runner measured the six fixtures in a dedicated Chromium worker and wrote the resulting JSON and CSV files. The manifest identifies both the gameplay build and the benchmark worker.

## Reproduction

From the application folder run `npm ci`, `npm run build` and `npm run benchmark`. The runner reuses a matching localhost preview or starts and closes one for the measurement.

## Measurements

Each fixture uses seed 71584, three planners, at least 10 untimed warm-ups and 30 recorded trials per planner. Inspect manifest.json for the build fingerprint, observation time and host profile. Each fixture JSON includes its frozen input, raw trial rows and runtime summary. CSV contains the tabular rows.

Reproduced paths, costs and counters can be compared directly under identical input. Runtime in milliseconds depends on the host, browser, warm-up and nearby workloads. Browser heap use was unavailable. System memory in the manifest describes the device capacity.

profile.json reports observed frame cadence and input-to-RAF samples on the game page, first on its own and then while the BM-06 worker executes. These observations describe this headless browser session.
