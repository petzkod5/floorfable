import type { Chart } from "./chart.ts";
import type { EarlierHome } from "./earlier-home.ts";
import { findPoints } from "./find-points.ts";
import type { Points } from "./find-points.ts";
import type { HomeTracer, Shapes } from "./home-tracer.ts";
import { layOutCharts } from "./lay-out-charts.ts";
import type { Outline } from "./lay-out-charts.ts";
import { litOutlines } from "./lit-outlines.ts";
import type { TracedHome } from "./traced-home.ts";

export type Places = { charts: (Chart | null)[]; points: Points; views: TracedHome["views"] };

export function findPlaces(shapes: Shapes, tracer: HomeTracer, earlier: EarlierHome | null): Places {
  const { lit, views } = litOutlines(outlinesOf(shapes), { tracer, earlier });
  const laidOut = layOutCharts(lit.filter((outline) => outline !== null)).values();
  const charts = lit.map((outline) => outline && (laidOut.next().value ?? null));
  const points = findPoints(charts, { tracer, earlier });
  const isMeasured = new Set(points.list.map(({ surface }) => surface));
  return { charts: charts.map((chart, surface) => (isMeasured.has(surface) ? chart : null)), points, views };
}

function outlinesOf({ corners, surfaceOf, surfaces }: Shapes): Outline[] {
  const outlines = surfaces.map((surface): Outline => ({ surface, corners: [] }));
  for (const [triangle, surface] of surfaceOf.entries()) {
    for (let first = triangle * 9; first < triangle * 9 + 9; first += 3) {
      outlines[surface]?.corners.push([corners[first] ?? 0, corners[first + 1] ?? 0, corners[first + 2] ?? 0]);
    }
  }
  return outlines;
}
