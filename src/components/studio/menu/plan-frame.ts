import { isDrawnHere } from "../../../lib/picture.ts";
import type { HomeFloor } from "../home.ts";

export type PlanFrame = { left: number; top: number; width: number; height: number };

const MARGIN = 0.05;

export function planFrameOf({ picture, width, height, raw }: HomeFloor): PlanFrame {
  if (!isDrawnHere(picture)) {
    return { left: 0, top: 0, width, height };
  }
  const corners = raw.walls.flatMap(({ start, end }) => [start, end]);
  const across = corners.map(({ x }) => x);
  const down = corners.map(({ y }) => y);
  const [left, top] = [Math.min(...across), Math.min(...down)];
  const [wide, high] = [Math.max(...across) - left, Math.max(...down) - top];
  const margin = Math.max(wide, high) * MARGIN;
  return { left: left - margin, top: top - margin, width: wide + 2 * margin, height: high + 2 * margin };
}
