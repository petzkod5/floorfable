import type { Home } from "../home/home.ts";
import { roomsToPaint } from "../home/paint-surfaces.ts";
import { itemAt } from "../item-at.ts";
import { distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { isSameSpot, visibleCoats } from "../plan/paint/coats.ts";
import type { Coat, PaintSpot } from "../plan/paint/coats.ts";
import { outwardFrom } from "../plan/paint/stretches.ts";
import { findSurfaces } from "../plan/paint/surfaces.ts";

export type Follow = (room: number) => number | null;
type Paintable = { at: PaintSpot; room: number | null; facing: Spot | null };
type Carrying = { storey: number; follow: Follow };

const SAME_FACING = 0.9;

export function carryPaint(before: Home, after: Home, { storey, follow }: Carrying): Coat[] {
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
    const now = was && findSuccessor(was, fresh, follow);
    return now ? [{ ...coat, x: now.at.x, z: now.at.z }] : [];
  });
}

function findSuccessor(was: Paintable, fresh: Paintable[], follow: Follow): Paintable | undefined {
  const room = was.room === null ? null : follow(was.room);
  if (was.room !== null && room === null) {
    return undefined;
  }
  return fresh
    .filter((one) => one.room === room && one.at.part === was.at.part && facesAlike(one.facing, was.facing))
    .toSorted((first, second) => distance(first.at, was.at) - distance(second.at, was.at))
    .at(0);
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
