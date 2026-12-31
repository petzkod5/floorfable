import { itemAt } from "../../../lib/item-at.ts";
import { spotIn } from "./chart.ts";
import type { Chart, Triple } from "./chart.ts";
import type { Point } from "./find-points.ts";
import { nearestSpot, skyPart } from "./home-tracer.ts";
import type { HomeTracer } from "./home-tracer.ts";
import type { KeptSights } from "./kept-sights.ts";
import { directionsOver, RAYS } from "./spread-rays.ts";

type Sight = { charts: (Chart | null)[]; tracer: HomeTracer; kept: KeptSights | null };

const NEXT_AFTER_GOLDEN = 0.754878;

const directions = directionsOver(RAYS);

export function gatherSeen(points: Point[], sight: Sight): Uint16Array<ArrayBuffer> {
  const seen = new Uint16Array(points.length * RAYS);
  for (const [index, point] of points.entries()) {
    const { spot, at, chart } = point;
    const before = sight.kept?.seenFrom(point);
    const turn = (((spot - spotIn(chart, 0, 0)) * NEXT_AFTER_GOLDEN) % 1) * 2 * Math.PI;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    for (const [ray, [wide, high, ahead]] of directions.entries()) {
      const across = wide * cos - high * sin;
      const up = wide * sin + high * cos;
      const toward: Triple = [
        chart.across[0] * across + chart.up[0] * up + chart.facing[0] * ahead,
        chart.across[1] * across + chart.up[1] * up + chart.facing[1] * ahead,
        chart.across[2] * across + chart.up[2] * up + chart.facing[2] * ahead,
      ];
      const known = before ? sight.kept?.spotNow(at, toward, before[ray] ?? 0) : null;
      seen[index * RAYS + ray] = known ?? spotSeen(at, toward, sight);
    }
  }
  return seen;
}

function spotSeen(at: Triple, toward: Triple, { charts, tracer }: Sight): number {
  const hit = tracer.look(at, toward);
  if (!hit) {
    return skyPart(toward);
  }
  const chart = hit.isInside ? null : itemAt(charts, hit.surface);
  return chart ? nearestSpot(chart, hit.place) : 0;
}
