import type { ReactNode } from "react";

// Decorative interface glyphs. The surrounding control supplies its accessible name.
const shapes: Record<string, ReactNode> = {
  home: (
    <>
      <path d="m3 10 9-7 9 7v10H3z" />
      <path d="M9 20v-7h6v7" />
    </>
  ),
  play: <path d="m8 4 12 8-12 8z" />,
  game: (
    <>
      <path d="M8 7h8c3 0 4 2 5 8 1 5-2 6-5 2H8c-3 4-6 3-5-2 1-6 2-8 5-8Z" />
      <path d="M6 12h5m-2.5-2.5v5" />
      <circle cx="16" cy="12" r=".7" />
      <circle cx="18" cy="14" r=".7" />
    </>
  ),
  lab: (
    <>
      <path d="M9 3h6m-5 0v6l-6 10q-.7 2 2 2h12q2.7 0 2-2L14 9V3" />
      <path d="M7.5 15h9" />
    </>
  ),
  compare: (
    <>
      <rect x="3" y="5" width="7" height="15" rx="1.5" />
      <rect x="14" y="5" width="7" height="15" rx="1.5" />
      <path d="M6.5 9v6m11-4v4" />
    </>
  ),
  docs: (
    <>
      <path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z" />
      <path d="M12 6v14" />
    </>
  ),
  settings: (
    <>
      <path d="M3 7h5m4 0h9M3 17h9m4 0h5" />
      <circle cx="10" cy="7" r="2" />
      <circle cx="14" cy="17" r="2" />
    </>
  ),
  about: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6m0-10v.2" />
    </>
  ),
  graph: (
    <>
      <circle cx="5" cy="14" r="2.4" />
      <circle cx="11" cy="5" r="2.4" />
      <circle cx="19" cy="15" r="2.4" />
      <path d="m6.5 12 3-5m3.1.1 4.8 6M7.6 14.4l8.8.5" />
    </>
  ),
  maze: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h8V3m4 6h6M8 15h7v6m0-9v3" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  terminal: (
    <>
      <rect x="2.5" y="4" width="19" height="16" rx="2.5" />
      <path d="m6 9 3 3-3 3m6 0h5" />
    </>
  ),
  pulse: <path d="M2 13h5l3-8 4 14 3-8 2 2h3" />,
  pause: (
    <>
      <path d="M7 5h3v14H7zm7 0h3v14h-3z" />
    </>
  ),
  next: (
    <>
      <path d="m5 5 10 7-10 7zm13 0v14" />
    </>
  ),
  prev: (
    <>
      <path d="m19 5-10 7 10 7zM6 5v14" />
    </>
  ),
  reset: (
    <>
      <path d="M3 11a9 9 0 1 1 2 7M3 5v6h6" />
    </>
  ),
  stop: <rect x="5" y="5" width="14" height="14" rx="2" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  sidebar: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16m7-11-3 3 3 3" />
    </>
  ),
  chevron: <path d="m9 6 6 6-6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m4 12 5 5L20 6" />,
  code: (
    <>
      <path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 10 5-10 5L2 8Zm-9 9 9 5 9-5m-18 4 9 5 9-5" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 1v4m0 14v4M1 12h4m14 0h4" />
    </>
  ),
  route: (
    <>
      <circle cx="5" cy="6" r="2" />
      <circle cx="19" cy="18" r="2" />
      <path d="M7 6h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10" />
    </>
  ),
  speed: (
    <>
      <path d="M3 18a10 10 0 1 1 18 0H3Z" />
      <path d="m12 14 5-5" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M6 9h1m3 0h1m3 0h1m3 0h.1M6 12h1m3 0h1m3 0h1m3 0h.1M8 15h8" />
    </>
  ),
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />,
  eye: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  expand: <path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6" />,
  bolt: <path d="m14 2-9 12h6l-1 8 9-13h-6z" />,
  chip: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4" />
    </>
  ),
  crosshair: (
    <>
      <circle cx="12" cy="12" r="6" />
      <path d="M12 2v5m0 10v5M2 12h5m10 0h5" />
    </>
  ),
  book: (
    <>
      <path d="M4 3h14a2 2 0 0 1 2 2v16H5a3 3 0 0 1-2-3V5q0-2 1-2Zm0 14h16" />
    </>
  ),
};

const aliases: Record<string, string> = {
  arcade: "game",
  gameplay: "game",
  controller: "game",
  gamepad: "game",
  laboratory: "lab",
  comparison: "compare",
  documentation: "docs",
  info: "about",
  network: "graph",
  path: "route",
  controls: "settings",
  activity: "pulse",
  step: "next",
  previous: "prev",
  restart: "reset",
  refresh: "reset",
  fullscreen: "expand",
  visibility: "eye",
  monitor: "terminal",
  cpu: "chip",
};

export function Icon({
  name,
  size = 18,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const key = name.toLowerCase();
  return (
    <svg
      className={`ui-icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes[aliases[key] ?? key] ?? shapes.chip}
    </svg>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`brand${compact ? " brand--compact" : ""}`}
      aria-label="Maze Circuit"
    >
      <svg
        className="brand-mark"
        aria-hidden="true"
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
      >
        <path
          d="M10 3h16l7 7v16l-7 7H10l-7-7V10z"
          fill="#08242B"
          stroke="#276A70"
        />
        <path
          d="M10 24V12l4-4h9m4 5v11l-4 4H13"
          stroke="#00F7FF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15 22v-8h6v7h-3"
          stroke="#A457F4"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="27" cy="10" r="2.2" fill="#FFD116" />
      </svg>
      {!compact && (
        <span className="brand-name">
          Maze <strong>Circuit</strong>
        </span>
      )}
    </span>
  );
}

export default Brand;
