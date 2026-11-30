import { useEffect } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { Lab } from "./Lab";
import { AlgorithmLibrary } from "./AlgorithmLibrary";
import { Documents } from "./Documents";
import { Play } from "./Play";
import { Compare } from "./Compare";
import { Brand, Icon } from "./Brand";
import { act, useAppDispatch, useAppSelector } from "./store";
const links = [
  ["Arcade", "game", "/play"],
  ["Pathfinding studio", "graph", "/lab/pathfinding"],
  ["Algorithm library", "layers", "/lab"],
  ["Planner comparison", "compare", "/compare"],
  ["Documentation", "docs", "/docs"],
  ["Settings", "settings", "/settings"],
];
export function App() {
  const location = useLocation(),
    dispatch = useAppDispatch(),
    reduced = useAppSelector((s) => s.settings.reduced);
  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reduced);
  }, [reduced]);
  useEffect(() => {
    const target =
      location.pathname === "/lab" && location.hash
        ? document.getElementById(location.hash.slice(1))
        : null;
    if (target) {
      if (target.tagName === "ARTICLE")
        dispatch(act.view({ id: target.id, cursor: 0 }));
      target.focus({ preventScroll: true });
      target.scrollIntoView?.({ block: "start" });
    } else window.scrollTo(0, 0);
  }, [location.key, location.pathname, location.hash, dispatch]);
  const isStudio =
    location.pathname === "/" ||
    (location.pathname.startsWith("/lab/") &&
      ![
        "/lab/dfs",
        "/lab/greedy",
        "/lab/minimax",
        "/lab/random",
        "/lab/shuffle",
        "/lab/collision",
        "/lab/hash",
      ].includes(location.pathname));
  const name =
    links.find((l) => l[2] === location.pathname)?.[0] ??
    (isStudio
      ? "Pathfinding studio"
      : location.pathname.startsWith("/lab")
        ? "Algorithm lesson"
        : "Project overview");
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" aria-label="Maze Circuit home">
          <Brand />
        </Link>
        <nav aria-label="Main navigation">
          {[
            ["Workspace", links.slice(0, 4)],
            ["Project", links.slice(4)],
          ].map(([group, items]) => (
            <div className="nav-group" key={group as string}>
              <span className="nav-label">{group as string}</span>
              {(items as string[][]).map(([label, icon, url]) => (
                <NavLink
                  end
                  key={url}
                  to={url}
                  title={label}
                  className={({ isActive }) =>
                    "nav-link " +
                    (isActive || (url === "/lab/pathfinding" && isStudio)
                      ? "active"
                      : "")
                  }
                >
                  <Icon name={icon} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <Icon name="pulse" />
          <span>
            LOCAL ENGINE <b>ONLINE</b>
          </span>
        </div>
      </aside>
      <main className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <Icon name="sidebar" size={17} /> Workspace <span>/</span>{" "}
            <strong>{name}</strong>
          </div>
          <div className="topbar-actions">
            <Link className="help-link" to="/docs">
              <Icon name="book" size={16} /> Guide
            </Link>
          </div>
        </header>
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Lab />} />
            <Route path="/play" element={<Play />} />
            <Route path="/lab" element={<AlgorithmLibrary />} />
            <Route path="/lab/:id" element={<Lab />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/docs" element={<Documents />} />
            <Route path="/about" element={<About />} />
            <Route path="/settings" element={<Settings />} />
            <Route
              path="*"
              element={
                <>
                  <h1>Page not found</h1>
                  <Link to="/">Open the studio</Link>
                </>
              }
            />
          </Routes>
        </div>
      </main>
    </div>
  );
}
function About() {
  return (
    <article className="panel about">
      <p className="eyebrow">University algorithms project</p>
      <h1>Maze Circuit</h1>
      <p>
        A single-player maze arcade and interactive laboratory for ten
        algorithms. Four ghost roles share one switchable pathfinding service
        across five original mazes.
      </p>
      <p>Ahmed Ayyad · SAP ID 71584</p>
      <p>
        React, TypeScript, Redux Toolkit and Canvas 2D. Original maze layouts
        and interface artwork. The planner comparison uses the same search
        functions as the game.
      </p>
      <Link to="/play" className="button primary">
        Enter arcade
      </Link>
    </article>
  );
}
function Settings() {
  const s = useAppSelector((s) => s.settings),
    dispatch = useAppDispatch();
  return (
    <>
      <div className="page-heading">
        <h1>Settings</h1>
      </div>
      <section className="panel settings-list">
        <h2>Local preferences</h2>
        {(
          [
            ["paths", "Show ghost target lines"],
            ["visited", "Show ghost search history"],
            ["reduced", "Reduce interface motion"],
            ["mute", "Mute game sounds"],
          ] as const
        ).map(([key, label]) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={s[key]}
              onChange={(e) =>
                dispatch(act.setPreference({ key, value: e.target.checked }))
              }
            />
            {label}
          </label>
        ))}
      </section>
    </>
  );
}
