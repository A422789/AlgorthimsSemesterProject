import { useEffect, useRef, useState } from "react";
import { edgeWeight, type Graph as Data, type Step } from "../domain/graph";
import type { PathResult } from "../domain/search";
export const nodeName = (n: number, small: boolean) =>
  small
    ? String.fromCharCode(65 + (n % 26)) + (n >= 26 ? Math.floor(n / 26) : "")
    : String(n);
interface Props {
  g: Data;
  start: number;
  goal: number;
  steps: Step[];
  cursor: number;
  result?: PathResult;
  compact?: boolean;
  grid?: boolean;
  zoom?: number;
}
export function Graph({
  g,
  start,
  goal,
  steps,
  cursor,
  result,
  compact = false,
  grid = false,
  zoom = 1,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null),
    [offset, setOffset] = useState([0, 0]),
    drag = useRef<number[] | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    function paint() {
      const el = canvas!;
      const { width: w, height: h } = el.getBoundingClientRect();
      if (!w || !h) return;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      el.width = w * ratio;
      el.height = h * ratio;
      const ctx = el.getContext("2d");
      if (!ctx) return;
      const theme = getComputedStyle(el);
      const ink = (name: string) => theme.getPropertyValue(name).trim();
      const pathInk = ink("--cyan"),
        visitedInk = ink("--violet"),
        activeInk = ink("--yellow");
      ctx.scale(ratio, ratio);
      ctx.translate(w / 2 + offset[0], h / 2 + offset[1]);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2, -h / 2);
      const small = g.edges.length <= 50 && !grid,
        pad = compact ? 20 : small ? Math.min(67, w * 0.11) : 24;
      const xy = (n: number) => {
        const row = Math.floor(n / g.size),
          col = n % g.size,
          jitter = small && !compact;
        return [
          pad +
            ((w - 2 * pad) * (col + (jitter ? 0.18 * Math.sin(n * 1.8) : 0))) /
              Math.max(1, g.size - 1),
          pad +
            ((h - 2 * pad) * (row + (jitter ? 0.16 * Math.cos(n * 2.4) : 0))) /
              Math.max(1, g.rows - 1),
        ];
      };
      const size = Math.max(
          2,
          Math.min((w - pad * 2) / (g.size - 1), (h - pad * 2) / (g.rows - 1)),
        ),
        r = small
          ? Math.min(compact ? 12 : 24, size * 0.29)
          : Math.min(size * 0.38, 9);
      const done = cursor >= steps.length,
        visited = new Set<number>(),
        d = new Map<number, number>(),
        frontier = new Set<number>();
      for (let i = 0; i < Math.min(cursor, steps.length); i++) {
        const e = steps[i];
        if (e.node !== undefined) {
          if (e.kind === "expand") {
            visited.add(e.node);
            frontier.delete(e.node);
          } else if (e.kind === "discover") frontier.add(e.node);
          if (e.value !== undefined) d.set(e.node, e.value);
        }
      }
      const route = done ? (result?.path ?? []) : [],
        pathSet = new Set(route),
        active = done ? undefined : steps[cursor - 1]?.node;
      const line = (a: number, b: number, color: string, lw: number) => {
        const [x, y] = xy(a),
          [xx, yy] = xy(b);
        ctx.beginPath();
        ctx.moveTo(x, y);
        if (g.tunnel && Math.abs((a % g.size) - (b % g.size)) > 1) {
          const side = x < xx ? -1 : 1;
          ctx.lineTo(x + side * 14, y);
          ctx.moveTo(xx - side * 14, yy);
          ctx.lineTo(xx, yy);
          ctx.fillStyle = color;
          ctx.font = "9px monospace";
          ctx.textAlign = "center";
          ctx.fillText("WRAP", x, y - 10);
          ctx.fillText("WRAP", xx, yy - 10);
        } else ctx.lineTo(xx, yy);
        ctx.lineWidth = lw;
        ctx.strokeStyle = color;
        ctx.stroke();
      };
      const badge = (
        s: string,
        x: number,
        y: number,
        fill: string,
        fg: string,
      ) => {
        ctx.font = "bold " + (compact ? 9 : 11) + "px monospace";
        const bw = ctx.measureText(s).width + 10;
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.roundRect(x - bw / 2, y - 8, bw, 16, 5);
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(s, x, y);
      };
      for (let a = 0; a < g.edges.length; a++)
        for (const b of g.edges[a])
          if (b > a) line(a, b, "#64606c", small ? 1.7 : 1);
      if (route.length) {
        ctx.shadowColor = pathInk;
        ctx.shadowBlur = small ? 9 : 2;
        for (let i = 1; i < route.length; i++)
          line(route[i - 1], route[i], pathInk, compact ? 2 : small ? 4 : 2);
        ctx.shadowBlur = 0;
      }
      if (small && !compact)
        for (let a = 0; a < g.edges.length; a++)
          for (const b of g.edges[a])
            if (b > a) {
              const [x, y] = xy(a),
                [xx, yy] = xy(b),
                on = route.some(
                  (n, i) =>
                    i > 0 &&
                    ((n === b && route[i - 1] === a) ||
                      (n === a && route[i - 1] === b)),
                );
              badge(
                String(edgeWeight(g, a, b)),
                (x + xx) / 2,
                (y + yy) / 2,
                on ? "#00f7ff" : "#24222c",
                on ? "#06242a" : "#d8cfe4",
              );
            }
      for (let i = 0; i < g.edges.length; i++) {
        if (!g.edges[i].length && !g.open?.[i]) continue;
        const [x, y] = xy(i),
          path = pathSet.has(i),
          accent =
            i === active
              ? activeInk
              : path
                ? pathInk
                : visited.has(i)
                  ? visitedInk
                  : frontier.has(i)
                    ? "#c8a8ef"
                    : "#666475";
        ctx.fillStyle = path
          ? "#08343c"
          : visited.has(i)
            ? "#23132f"
            : "#16141e";
        ctx.strokeStyle = accent;
        ctx.lineWidth = small ? (compact ? 2 : 3.5) : 1.5;
        ctx.beginPath();
        if (grid) ctx.roundRect(x - r, y - r, 2 * r, 2 * r, 2);
        else ctx.arc(x, y, r, 0, Math.PI * 2);
        if (frontier.has(i) && !path && active !== i) ctx.setLineDash([3, 3]);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        if (i === active) {
          ctx.beginPath();
          ctx.arc(x, y, r + 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (small) {
          ctx.fillStyle = "#f5f3fb";
          ctx.font = "bold " + Math.max(10, r * 0.9) + "px system-ui";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(nodeName(i, true), x, y);
          if (!compact && d.has(i))
            badge(String(d.get(i)), x, y + r + 10, "#09090f", "#cfc8db");
        }
        if (i === start || i === goal) {
          ctx.fillStyle = i === start ? "#74e2a0" : "#ff969b";
          ctx.textAlign = "center";
          ctx.font = "bold " + (compact ? 8 : 10) + "px monospace";
          ctx.fillText(
            i === start ? "START" : "TARGET",
            x,
            Math.max(9, y - r - 8),
          );
        }
      }
    }
    const obs = new ResizeObserver(paint);
    obs.observe(canvas);
    paint();
    return () => obs.disconnect();
  }, [g, start, goal, steps, cursor, result, compact, grid, zoom, offset]);
  return (
    <canvas
      tabIndex={0}
      title="Drag or use arrow keys to pan. Home or double-click resets the view."
      onKeyDown={(e) => {
        const d: Record<string, number[]> = {
          ArrowLeft: [-18, 0],
          ArrowRight: [18, 0],
          ArrowUp: [0, -18],
          ArrowDown: [0, 18],
        };
        if (e.key === "Home") {
          e.preventDefault();
          setOffset([0, 0]);
        } else if (d[e.key]) {
          e.preventDefault();
          setOffset([offset[0] + d[e.key][0], offset[1] + d[e.key][1]]);
        }
      }}
      ref={ref}
      className={"graph-canvas" + (compact ? " compact" : "")}
      aria-label={
        "Graph from " +
        start +
        " to " +
        goal +
        ", step " +
        cursor +
        " of " +
        steps.length
      }
      onDoubleClick={() => setOffset([0, 0])}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = [e.clientX - offset[0], e.clientY - offset[1]];
      }}
      onPointerMove={(e) => {
        if (drag.current)
          setOffset([e.clientX - drag.current[0], e.clientY - drag.current[1]]);
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
    />
  );
}
