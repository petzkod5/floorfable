import type { Home } from "../home/home.ts";
import { roomsToPaint } from "../home/paint-surfaces.ts";
import { itemAt } from "../item-at.ts";
import { distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { isSameSpot, visibleCoats } from "../plan/paint/coats.ts";
import type { Coat, PaintSpot } from "../plan/paint/coats.ts";
import { outwardFrom } from "../plan/paint/stretches.ts";
import { findSurfaces } from "../plan/paint/surfaces.ts";

export type Follow = (room: number) => number[];
type Paintable = { at: PaintSpot; room: number | null; facing: Spot | null };
type Carrying = { storey: number; follow: Follow; isInPlace: boolean };

const SAME_FACING = 0.9;
const SAME_WALL = 0.3;

export function carryPaint(before: Home, after: Home, { storey, follow, isInPlace }: Carrying): Coat[] {
  const isHere = (coat: Coat): boolean => (coat.storey ?? 0) === storey;
  if (!before.paint.some((coat) => isHere(coat))) {
    return before.paint;
  }
  const old = paintablesOn(before, storey);
  const all = paintablesOn(after, storey);
  const fresh = all.filter(({ at }) => !old.some((one) => isSameSpot(one.at, at)));
  return visibleCoats(before.paint).flatMap((coat) => {
    if (!isHere(coat) || all.some(({ at }) => isSameSpot(at, coat))) {
      return [coat];
    }
    const was = old.find(({ at }) => isSameSpot(at, coat));
    return was ? findSuccessors(was, fresh, { follow, isInPlace }).map(({ at: { x, z } }) => ({ ...coat, x, z })) : [];
  });
}

function findSuccessors(
  was: Paintable,
  fresh: Paintable[],
  { follow, isInPlace }: Omit<Carrying, "storey">,
): Paintable[] {
  const rooms = was.room === null ? [null] : follow(was.room);
  return rooms.flatMap(
    (room) =>
      fresh
        .filter((one) => one.room === room && one.at.part === was.at.part && facesAlike(one.facing, was.facing))
        .filter((one) => (rooms.length === 1 && !isInPlace) || isInLine(one.at, was))
        .toSorted(
          (first, second) =>
            Number(isInLine(second.at, was)) - Number(isInLine(first.at, was)) ||
            distance(first.at, was.at) - distance(second.at, was.at),
        )
        .at(0) ?? [],
  );
}

function isInLine({ x, z }: Spot, { at, facing }: Paintable): boolean {
  return facing === null || Math.abs((x - at.x) * facing.x + (z - at.z) * facing.z) < SAME_WALL;
}

function facesAlike(first: Spot | null, second: Spot | null): boolean {
  return first === null || second === null || first.x * second.x + first.z * second.z > SAME_FACING;
}

function paintablesOn(home: Home, storey: number): Paintable[] {
  const level = home.house.levels.find((one) => one.storey === storey);
  if (!level) {
    return [];
  }
  const walls = findSurfaces(level.plan).map(({ at, stretches }) => ({
    at: { ...at, storey },
    facing: outwardFrom(itemAt(stretches, 0)),
  }));
  return roomsToPaint(home, level, 0).flatMap(({ index, surfaces }) =>
    surfaces.map(({ target: { at } }) => ({
      at,
      room: index,
      facing: walls.find((wall) => isSameSpot(wall.at, at))?.facing ?? null,
    })),
  );
}
