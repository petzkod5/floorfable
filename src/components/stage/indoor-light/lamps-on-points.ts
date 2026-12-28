import { along, cross, dot, unit } from "./chart.ts";
import type { Triple } from "./chart.ts";
import type { Point } from "./find-points.ts";
import type { HomeTracer } from "./home-tracer.ts";
import type { LampReach } from "./lamp-reach.ts";

export type Place = Pick<Point, "at" | "chart">;
type Ray = { toward: Triple; distance: number };

export const FAINTEST = 0.01;
const NEAREST = 0.85;
const UP: Triple = [0, 1, 0];
const SPOTS_ON_SHADE = [
  [-0.6, -0.25],
  [-0.35, 0.4],
  [-0.1, -0.5],
  [0.1, 0.1],
  [0.35, 0.55],
  [0.6, -0.2],
] as const;
const FARTHEST_ASIDE = Math.max(...SPOTS_ON_SHADE.map(([sideways, upwards]) => Math.hypot(sideways, upwards)));
export const RAYS_END_WITHIN = 1 + FARTHEST_ASIDE;

export function lampsReaching(places: Place[], lamps: LampReach[], tracer: HomeTracer): LampReach[] {
  return lamps.filter((lamp) => places.some((place) => isReached(place, lamp, tracer)));
}

export function lampsOnPoint(place: Place, lamps: LampReach[], tracer: HomeTracer): number {
  let light = 0;
  for (const lamp of lamps) {
    const full = unblocked(place, lamp);
    if (full > 0) {
      const clear = raysToward(place, lamp).filter(({ toward, distance }) =>
        tracer.isClear(place.at, toward, distance),
      );
      light += (full * clear.length) / SPOTS_ON_SHADE.length;
    }
  }
  return light;
}

function isReached(place: Place, lamp: LampReach, tracer: HomeTracer): boolean {
  return (
    unblocked(place, lamp) > 0 &&
    raysToward(place, lamp).some(({ toward, distance }) => tracer.isClear(place.at, toward, distance))
  );
}

export function unblocked({ at, chart }: Place, reach: LampReach): number {
  const { at: middle, radius, strength } = reach.lamp;
  const away: Triple = [middle[0] - at[0], middle[1] - at[1], middle[2] - at[2]];
  const distance = Math.hypot(...away);
  if (distance <= radius) {
    return 0;
  }
  const light = strength * dot(chart.facing, unit(away)) * fadedBy(distance);
  return light >= FAINTEST && reach.mayReach(at) ? light : 0;
}

export function fadedBy(distance: number): number {
  return 1 / (distance ** 2 + NEAREST ** 2);
}

export function raysToward({ at }: Place, { lamp: { at: middle, radius } }: LampReach): Ray[] {
  const away: Triple = [middle[0] - at[0], middle[1] - at[1], middle[2] - at[2]];
  const distance = Math.hypot(...away) - radius;
  const toward = unit(away);
  const aside = unit(cross(Math.abs(toward[1]) > 0.99 ? [1, 0, 0] : UP, toward));
  const above = cross(toward, aside);
  return SPOTS_ON_SHADE.map(([sideways, upwards]) => ({
    toward: unit(along(along(away, aside, sideways * radius), above, upwards * radius)),
    distance,
  }));
}
