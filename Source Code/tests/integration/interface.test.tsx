// @vitest-environment jsdom
import { afterEach, describe, it, expect, vi } from "vitest";
import {
  render,
  screen,
  cleanup,
  fireEvent,
  within,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { StrictMode } from "react";
import { App } from "../../src/presentation/App";
import { circuit, lessonRun, type LessonId } from "../../src/application/lab";
import { lessons } from "../../src/presentation/lessons";
import {
  store,
  game,
  requestPlanner,
  resetSavedRun,
  act,
  restart,
  publish,
} from "../../src/presentation/store";
afterEach(() => {
  cleanup();
  restart(71584);
  vi.restoreAllMocks();
});
describe("application integration", () => {
  it("reproduces every event in all ten lesson traces on a fresh seeded fixture", () => {
    const seed = 71584;
    const ids = Object.keys(lessons) as LessonId[];
    expect(ids).toHaveLength(10);
    for (const id of ids) {
      const replay = () => {
        const { g, start, goal } = circuit(seed);
        return lessonRun(id, g, start, goal, seed);
      };
      const first = replay();
      expect(first.steps.length, id).toBeGreaterThan(1);
      expect(first.steps.at(-1)?.kind, id).toBe("finish");
      expect(replay(), id).toEqual(first);
    }
  });

  it("keeps one scheduler across Strict Mode mount, restart and unmount", () => {
    const live = new Map<number, FrameRequestCallback>();
    let handle = 0;
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      live.set(++handle, cb);
      return handle;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((n) => {
      live.delete(n);
    });
    const view = render(
      <StrictMode>
        <Provider store={store}>
          <MemoryRouter initialEntries={["/play"]}>
            <App />
          </MemoryRouter>
        </Provider>
      </StrictMode>,
    );
    expect(live.size).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Restart run" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm restart" }));
    expect(live.size).toBe(1);
    view.unmount();
    expect(live.size).toBe(0);
  });
  it("keeps hints and search overlays out of deterministic game outcomes", () => {
    game.play();
    const before = game.fingerprint();
    store.dispatch(act.setPreference({ key: "visited", value: true }));
    store.dispatch(act.setPreference({ key: "paths", value: true }));
    expect(game.fingerprint()).toBe(before);
  });
  it("navigates through real lesson content and semantic React controls", () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/lab"]}>
          <App />
        </MemoryRouter>
      </Provider>,
    );
    expect(
      screen.getByRole("heading", { name: "Algorithm library" }),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole("link", { name: /Fisher.Yates shuffle/i }),
    );
    expect(
      screen.getByRole("heading", { level: 2, name: /Fisher.Yates shuffle/i }),
    ).toBeTruthy();
    const card = within(
      screen.getByRole("article", { name: /Fisher.Yates shuffle/i }),
    );
    expect(store.getState().lab.id).toBe("shuffle");
    expect(card.getByText("Step 1 / 9")).toBeTruthy();
    fireEvent.click(card.getByRole("button", { name: /Next/ }));
    expect(card.getByText("Step 2 / 9")).toBeTruthy();
    fireEvent.click(card.getByRole("button", { name: "Reset" }));
    expect(card.getByText("Step 1 / 9")).toBeTruthy();
  });
  it("updates the paused engine and HUD atomically and preserves the board", () => {
    game.play();
    game.pause();
    const world = game.world;
    store.dispatch(requestPlanner("astar"));
    expect(game.world).toBe(world);
    expect(store.getState().game.planner).toBe("astar");
    expect(game.phase).toBe("paused");
  });
  it("keeps the highest player score when restarting", () => {
    const record = store.getState().game.best + 100;
    game.score = record;
    publish();
    restart();
    expect(store.getState().game.score).toBe(0);
    expect(store.getState().game.best).toBe(record);
    expect(JSON.parse(localStorage.getItem("pacman.highscore.v1")!)).toBe(
      record,
    );
  });

  it("clears saved arcade data and resets a later level without deleting unrelated storage", () => {
    localStorage.setItem("unrelated-test-key", "keep");
    try {
      restart(17);
      game.phase = "level complete";
      game.advance();
      game.score = store.getState().game.best + 100;
      publish();
      store.dispatch(act.setPreference({ key: "mute", value: true }));
      store.dispatch(act.setPreference({ key: "paths", value: true }));
      expect(store.getState().game.level).toBe(2);
      expect(localStorage.getItem("pacman.highscore.v1")).not.toBeNull();
      expect(localStorage.getItem("maze.settings.v1")).not.toBeNull();

      resetSavedRun();
      publish();
      expect(store.getState().game).toMatchObject({
        level: 1,
        phase: "ready",
        score: 0,
        best: 0,
        lives: 3,
      });
      expect(game).toMatchObject({ level: 1, seed: 71584 });
      expect(store.getState().settings).toMatchObject({
        mute: false,
        paths: false,
      });
      expect(localStorage.getItem("pacman.highscore.v1")).toBeNull();
      expect(localStorage.getItem("maze.settings.v1")).toBeNull();
      expect(localStorage.getItem("unrelated-test-key")).toBe("keep");
    } finally {
      localStorage.removeItem("unrelated-test-key");
    }
  });
  it("stores only validated preferences and degrades on denied writes", () => {
    store.dispatch(act.setPreference({ key: "mute", value: false }));
    expect(JSON.parse(localStorage.getItem("maze.settings.v1")!).mute).toBe(
      false,
    );
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw Error("denied");
    });
    game.score = 9999;
    publish();
    expect(store.getState().game.persistent).toBe(false);
    expect(game.score).toBe(9999);
  });
});
