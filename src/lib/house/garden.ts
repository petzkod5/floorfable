import { clamp, distance } from "../plan/geometry.ts";
import type { Bounds, Spot } from "../plan/geometry.ts";

export const GARDEN_REACH = 15;
const SLOWING = 5;

export function distanceFrom(home: Bounds, spot: Spot): number {
  return distance(spot, nearestIn(home, spot));
}

export function slowNearEdge(from: Spot, hop: Spot, home: Bounds): Spot {
  const gap = distanceFrom(home, from);
  if (gap <= GARDEN_REACH - SLOWING) {
    return hop;
  }
  const nearest = nearestIn(home, from);
  const away = { x: (from.x - nearest.x) / gap, z: (from.z - nearest.z) / gap };
  const outward = Math.max(hop.x * away.x + hop.z * away.z, 0);
  const lost = outward * (1 - Math.max(GARDEN_REACH - gap, 0) / SLOWING);
  return { x: hop.x - away.x * lost, z: hop.z - away.z * lost };
}

function nearestIn({ left, right, top, bottom }: Bounds, { x, z }: Spot): Spot {
  return { x: clamp(x, left, right), z: clamp(z, top, bottom) };
}
