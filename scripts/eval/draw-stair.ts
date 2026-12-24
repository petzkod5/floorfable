import type { Pixel, RawPlan } from "../../src/lib/plan/schema.ts";
import { drawLine, drawText, INK } from "./svg.ts";

type RawStair = RawPlan["stairs"][number];

const TREAD = 26;

export function drawStair({ way, path, width }: RawStair, zoom: number): string[] {
  const [start] = path;
  if (!start) {
    return [];
  }
  const treads = path.slice(1).flatMap((end, index) => drawFlight(path[index] ?? start, end, { width, zoom }));
  const arrow = `<polyline points="${path.map(({ x, y }) => `${x},${y}`).join(" ")}" fill="none" stroke="${INK}" stroke-width="${2 * zoom}"/>`;
  return [...treads, arrow, drawText(start, way === "up" ? "UP" : "DN", { size: 18 * zoom })];
}

function drawFlight(start: Pixel, end: Pixel, { width, zoom }: { width: number; zoom: number }): string[] {
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const along = { x: (end.x - start.x) / length, y: (end.y - start.y) / length };
  const count = Math.max(1, Math.round(length / (TREAD * zoom)));
  return Array.from({ length: count + 1 }, (_, index) => {
    const at = { x: start.x + (along.x * length * index) / count, y: start.y + (along.y * length * index) / count };
    const half = width / 2;
    return drawLine(
      { x: at.x - along.y * half, y: at.y + along.x * half },
      { x: at.x + along.y * half, y: at.y - along.x * half },
      { stroke: INK, width: 1.5 * zoom },
    );
  });
}
