import { itemAt } from "../../../lib/item-at.ts";
import type { Chart, Triple } from "./chart.ts";
import type { Point } from "./find-points.ts";
import { nearestSpot, skyPart } from "./home-tracer.ts";
import type { HomeTracer } from "./home-tracer.ts";
import { directionsOver } from "./spread-rays.ts";

export const RAYS = 64;
const NEXT_AFTER_GOLDEN = 0.754878;

const directions = directionsOver(RAYS);

export function gatherSeen(points: Point[], charts: (Chart | null)[], tracer: HomeTracer): Uint16Array<ArrayBuffer> {
  const seen = new Uint16Array(points.length * RAYS);
  for (const [index, { spot, at, chart }] of points.entries()) {
    const turn = ((spot * NEXT_AFTER_GOLDEN) % 1) * 2 * Math.PI;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    for (const [ray, [wide, high, ahead]] of directions.entries()) {
      const across = wide * cos - high * sin;
      const up = wide * sin + high * cos;
      const toward: Triple = [
        chart.across[0] * across + chart.up[0] * up + chart.facing[0] * ahead,
        chart.across[1] * across + chart.up[1] * up + chart.facing[1] * ahead,
        chart.across[2] * across + chart.up[2] * up + chart.facing[2] * ahead,
      ];
      seen[index * RAYS + ray] = spotSeen(at, toward, charts, tracer);
    }
  }
  return seen;
}

function spotSeen(at: Triple, toward: Triple, charts: (Chart | null)[], tracer: HomeTracer): number {
  const hit = tracer.look(at, toward);
  if (!hit) {
    return skyPart(toward);
  }
  const chart = hit.isInside ? null : itemAt(charts, hit.surface);
  return chart ? nearestSpot(chart, hit.place) : 0;
}
