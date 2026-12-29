import { distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";

type Limits<Place> = { most: number; chosen?: Place[]; leastApart?: number };

export const LEAST_APART = 0.5;

export function spreadOut<Place extends { at: Spot }>(
  places: Place[],
  { most, chosen: before = [], leastApart = LEAST_APART }: Limits<Place>,
): Place[] {
  const chosen = [...before];
  const isApart = ({ at }: Place): boolean => chosen.every((one) => distance(at, one.at) >= leastApart);
  let rest = places.filter((place) => isApart(place));
  while (chosen.length < most) {
    const next = farthestFrom(chosen, rest);
    if (!next) {
      break;
    }
    chosen.push(next);
    rest = rest.filter((place) => isApart(place));
  }
  return chosen;
}

function farthestFrom<Place extends { at: Spot }>(chosen: Place[], places: Place[]): Place | null {
  let best: Place | null = null;
  let farthest = -1;
  for (const place of places) {
    const reach = Math.min(...chosen.map(({ at }) => distance(at, place.at)));
    if (reach > farthest) {
      best = place;
      farthest = reach;
    }
  }
  return best;
}
