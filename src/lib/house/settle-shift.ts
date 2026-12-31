import { distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Plan, Wall } from "../plan/model.ts";
import { distanceToWall } from "../plan/walls.ts";

type Axis = "x" | "z";
type Offset = { by: number; length: number };

const BESIDE_STAIRS = 1.6;
const SAME_WALL = 0.2;
const AGREE = 0.03;
const FEWEST = 2;

export function settleShift(lower: Plan, upper: Plan, shift: Spot): Spot {
  const [below, above] = [besideStairs(lower), besideStairs(upper)];
  return {
    x: shift.x + offsetOn("x", { below, above }, shift),
    z: shift.z + offsetOn("z", { below, above }, shift),
  };
}

function besideStairs({ walls, stairs }: Plan): Wall[] {
  const spots = stairs.flatMap(({ path }) => path);
  return walls.filter((wall) => spots.some((spot) => distanceToWall(spot, wall) < BESIDE_STAIRS));
}

function offsetOn(axis: Axis, { below, above }: { below: Wall[]; above: Wall[] }, shift: Spot): number {
  const offsets = below.flatMap((lower) =>
    above.flatMap((upper) => {
      const by = lower.start[axis] - upper.start[axis] - shift[axis];
      const isSame = runsAcross(lower, axis) && runsAcross(upper, axis) && Math.abs(by) < SAME_WALL;
      return isSame ? [{ by, length: Math.min(lengthOf(lower), lengthOf(upper)) }] : [];
    }),
  );
  const [agreeing] = offsets
    .map(({ by }) => offsets.filter((other) => Math.abs(other.by - by) < AGREE))
    .toSorted((first, second) => totalOf(second) - totalOf(first));
  return agreeing && agreeing.length >= FEWEST
    ? agreeing.reduce((sum, { by, length }) => sum + by * length, 0) / totalOf(agreeing)
    : 0;
}

function runsAcross({ start, end }: Wall, axis: Axis): boolean {
  return start[axis] === end[axis];
}

function lengthOf({ start, end }: Wall): number {
  return distance(start, end);
}

function totalOf(offsets: Offset[]): number {
  return offsets.reduce((sum, { length }) => sum + length, 0);
}
