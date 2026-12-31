import { withContent } from "../home/home.ts";
import type { Home, HomeFloor } from "../home/home.ts";
import type { Level } from "../house/level.ts";
import { movePlan } from "../house/move-plan.ts";
import { itemAt } from "../item-at.ts";
import { buildPlan } from "../plan/build.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Fixed } from "../plan/saved-plan.ts";
import { carryFlooring } from "./carry-flooring.ts";
import { carryPaint } from "./carry-paint.ts";
import type { Follow } from "./carry-paint.ts";
import { sketchOf, toSavedPlan } from "./sketch.ts";
import type { Sketch } from "./sketch.ts";

export type Redrawing = { level: Level; sketch: Sketch; follow?: Follow; isInPlace?: boolean };

export function sketchOfLevel({ plan, shift }: Level): Sketch {
  return sketchOf(movePlan(plan, shift));
}

export function redrawFloors(home: Home, redrawings: Redrawing[]): Home {
  const floors = pinFloors(home).map((floor) => {
    const redrawing = redrawings.find(({ level }) => level.storey === floor.storey);
    return redrawing ? redraw(floor, redrawing) : floor;
  });
  const redrawn = withContent(home, { ...home, floors });
  let { paint, flooring } = home;
  for (const { level, follow = (room: number) => [room], isInPlace = false } of redrawings) {
    paint = carryPaint({ ...home, paint }, redrawn, { storey: level.storey, follow, isInPlace });
    flooring = carryFlooring({ ...home, flooring }, redrawn, { storey: level.storey, follow });
  }
  const isUndecorated = paint === home.paint && flooring === home.flooring;
  return isUndecorated ? redrawn : withContent(redrawn, { ...redrawn, paint, flooring });
}

export function placeOfGround({ house }: Home): Spot {
  return house.ground.plan.place ?? { x: 0, z: 0 };
}

export function pinFloors(home: Home): HomeFloor[] {
  const origin = placeOfGround(home);
  return home.floors.map((floor, index) => {
    const { shift } = itemAt(home.house.levels, index);
    const place = { x: shift.x + origin.x, z: shift.z + origin.z };
    return floor.raw.fixed ? floor : pin(floor, place);
  });
}

function pin(floor: HomeFloor, place: Spot): HomeFloor {
  const { center, scale } = floor.plan;
  const fixed = { center, ...scale, place, isRedrawn: false };
  return { ...floor, raw: { ...floor.raw, fixed }, plan: { ...floor.plan, place } };
}

function redraw(floor: HomeFloor, { level, sketch }: Redrawing): HomeFloor {
  const { center, scale, place } = floor.plan;
  const fixed: Fixed = { center, ...scale, place: place ?? { x: 0, z: 0 }, isRedrawn: true };
  const raw = toSavedPlan(withoutShift(sketch, level.shift), fixed, floor.raw.notes);
  return { ...floor, raw, plan: buildPlan(raw) };
}

function withoutShift({ walls, openings, rooms, stairs }: Sketch, { x, z }: Spot): Sketch {
  const back = (spot: Spot): Spot => ({ x: spot.x - x, z: spot.z - z });
  return {
    walls: walls.map((wall) => ({ ...wall, start: back(wall.start), end: back(wall.end) })),
    openings: openings.map((opening) => ({ ...opening, start: back(opening.start), end: back(opening.end) })),
    rooms: rooms.map((room) => ({ ...room, corners: room.corners.map((corner) => back(corner)) })),
    stairs: stairs.map((stair) => ({ ...stair, path: stair.path.map((spot) => back(spot)) })),
  };
}
