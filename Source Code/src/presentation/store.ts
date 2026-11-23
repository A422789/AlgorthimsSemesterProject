import {
  configureStore,
  createSlice,
  createListenerMiddleware,
  type PayloadAction,
  createAction,
} from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { Game } from "../domain/game";
import { levelData } from "../config/levels";
import type { Planner } from "../domain/graph";
function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}
const raw = read("maze.settings.v1") ?? {};
const settings = createSlice({
  name: "settings",
  initialState: {
    paths: raw.paths === true,
    visited: raw.visited === true,
    reduced: raw.reduced === true,
    mute: raw.mute !== false,
  },
  reducers: {
    setPreference(
      s,
      a: PayloadAction<{ key: keyof typeof s; value: boolean }>,
    ) {
      s[a.payload.key] = a.payload.value;
    },
  },
});
const savedBest = read("pacman.highscore.v1");
export let game = new Game(71584, levelData);
export function restart(seed = game.seed) {
  game = new Game(seed, levelData);
  publish();
}
export const hudOf = (g: Game) => ({
  phase: g.phase,
  level: g.level,
  score: g.score,
  lives: g.lives,
  remaining: g.world.pellets.size + g.world.power.size,
  planner: g.planner,
  minimax: g.minimax,
  greedy: g.greedy,
  seconds: Math.ceil(g.fright / 60),
});
const hud = createSlice({
  name: "game",
  initialState: {
    ...hudOf(game),
    best:
      Number.isSafeInteger(savedBest) && savedBest >= 0
        ? (savedBest as number)
        : 0,
    persistent: true,
  },
  reducers: {
    updated(s, a: PayloadAction<ReturnType<typeof hudOf>>) {
      Object.assign(s, a.payload);
      s.best = Math.max(s.best, a.payload.score);
    },
    storageDenied(s) {
      s.persistent = false;
    },
  },
});
const lab = createSlice({
  name: "lab",
  initialState: { id: "bfs", cursor: 0, speed: 6 },
  reducers: {
    view(s, a: PayloadAction<{ id: string; cursor: number }>) {
      Object.assign(s, a.payload);
    },
    speed(s, a: PayloadAction<number>) {
      s.speed = a.payload;
    },
  },
});
const compare = createSlice({
  name: "comparison",
  initialState: {
    cursor: 0,
    preset: "",
    capture: null as null | {
      g: import("../domain/graph").Graph;
      seed: number;
      start: number;
      goal: number;
    },
  },
  reducers: {
    step(s, a: PayloadAction<number>) {
      s.cursor = a.payload;
    },
    snapshot(s, a: PayloadAction<NonNullable<typeof s.capture>>) {
      s.capture = a.payload;
    },
  },
});
export const act = {
  ...settings.actions,
  ...lab.actions,
  ...compare.actions,
};
export const requestPlanner = createAction<Planner>("game/requestPlanner");
const listener = createListenerMiddleware();
export const store = configureStore({
  reducer: {
    game: hud.reducer,
    settings: settings.reducer,
    lab: lab.reducer,
    comparison: compare.reducer,
  },
  middleware: (def) => def().prepend(listener.middleware),
});
listener.startListening({
  actionCreator: requestPlanner,
  effect: (a) => {
    game.setPlanner(a.payload);
    publish();
  },
});
listener.startListening({
  actionCreator: settings.actions.setPreference,
  effect: () => {
    try {
      localStorage.setItem(
        "maze.settings.v1",
        JSON.stringify(store.getState().settings),
      );
    } catch {
      store.dispatch(hud.actions.storageDenied());
    }
  },
});
export const useAppSelector =
  useSelector.withTypes<ReturnType<typeof store.getState>>();
export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>();
export function publish() {
  const next = hudOf(game),
    last = store.getState().game;
  if (
    (Object.keys(next) as (keyof typeof next)[]).some(
      (k) => next[k] !== last[k],
    )
  )
    store.dispatch(hud.actions.updated(next));
  if (next.score > last.best) {
    try {
      localStorage.setItem("pacman.highscore.v1", JSON.stringify(next.score));
    } catch {
      store.dispatch(hud.actions.storageDenied());
    }
  }
}
