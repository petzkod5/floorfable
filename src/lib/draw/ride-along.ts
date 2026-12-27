import { clamp, middleOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import type { DrawnOpening } from "./sketch.ts";
import { alongLine, lengthOf, partOfLine, shadowOn } from "./spans.ts";

export type Ride = { from: Segment; to: Segment; carry: (spot: Spot) => Spot };

const IN_WALL = 0.3;
const FROM_CORNER = 0.1;

export function rideAlong(opening: DrawnOpening, rides: Ride[]): DrawnOpening {
  const width = lengthOf(opening);
  const ride = rides.find(({ from }) =>
    shadowOn(from, opening, IN_WALL).some((span) => span.to - span.from > width / 2),
  );
  if (!ride || lengthOf(ride.to) < width + 2 * FROM_CORNER) {
    return opening;
  }
  const reach = width / 2 + FROM_CORNER;
  const middle = clamp(alongLine(ride.to, ride.carry(middleOf(opening))), reach, lengthOf(ride.to) - reach);
  return { kind: opening.kind, ...partOfLine(ride.to, { from: middle - width / 2, to: middle + width / 2 }) };
}
