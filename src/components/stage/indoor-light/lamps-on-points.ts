import { along, cross, dot, unit } from "./chart.ts";
import type { PlacedLamp, Triple } from "./chart.ts";
import type { Point } from "./find-points.ts";
import type { HomeTracer } from "./home-tracer.ts";

type Place = Pick<Point, "at" | "chart">;

const FAINTEST = 0.01;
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

export function lampsReaching(places: Place[], lamps: PlacedLamp[], tracer: HomeTracer): PlacedLamp[] {
  return lamps.filter((lamp) => places.some((place) => lampOnPoint(place, lamp, tracer) > 0));
}

export function lampsOnPoint(place: Place, lamps: PlacedLamp[], tracer: HomeTracer): number {
  return lamps.reduce((light, lamp) => light + lampOnPoint(place, lamp, tracer), 0);
}

function lampOnPoint({ at, chart }: Place, { at: middle, radius, strength }: PlacedLamp, tracer: HomeTracer): number {
  const away: Triple = [middle[0] - at[0], middle[1] - at[1], middle[2] - at[2]];
  const distance = Math.hypot(...away);
  if (distance <= radius) {
    return 0;
  }
  const toward = unit(away);
  const light = (strength * dot(chart.facing, toward)) / (distance ** 2 + NEAREST ** 2);
  if (light < FAINTEST) {
    return 0;
  }
  const aside = unit(cross(Math.abs(toward[1]) > 0.99 ? [1, 0, 0] : UP, toward));
  const above = cross(toward, aside);
  const clear = SPOTS_ON_SHADE.filter(([sideways, upwards]) => {
    const spot = along(along(away, aside, sideways * radius), above, upwards * radius);
    return tracer.isClear(at, unit(spot), distance - radius);
  });
  return (light * clear.length) / SPOTS_ON_SHADE.length;
}
