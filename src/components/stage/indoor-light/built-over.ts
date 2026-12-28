import { FIRST_SKY } from "./chart.ts";
import type { Chart } from "./chart.ts";
import type { Point } from "./find-points.ts";
import { RAYS } from "./spread-rays.ts";

type Outlook = { points: number; sky: number };

const MOSTLY_OUTDOORS = 0.2;
const THROUGH_A_SEAM = 0.03;

export function withoutBuiltOver(points: Point[], seen: Uint16Array): Point[] {
  const outlooks = new Map<Chart, Outlook>();
  const skies = points.map(({ chart }, index) => {
    const sky = shareOfSky(seen.subarray(index * RAYS, (index + 1) * RAYS));
    const before = outlooks.get(chart) ?? { points: 0, sky: 0 };
    outlooks.set(chart, { points: before.points + 1, sky: before.sky + sky });
    return sky;
  });
  return points.filter(({ chart }, index) => {
    const whole = outlooks.get(chart);
    const isOutdoors = whole !== undefined && whole.sky / whole.points > MOSTLY_OUTDOORS;
    return !isOutdoors || (skies[index] ?? 0) > THROUGH_A_SEAM;
  });
}

function shareOfSky(seen: Uint16Array): number {
  return seen.reduce((sum, spot) => sum + (spot >= FIRST_SKY ? 1 : 0), 0) / RAYS;
}
