import type { DesignOrder } from "../../../lib/design/design.ts";
import { keptOn } from "../../../lib/design/place-design.ts";
import { limitsOn } from "../../../lib/design/room-limits.ts";
import { roomsToDesign } from "../../../lib/design/rooms-to-design.ts";
import type { RoomToDesign } from "../../../lib/design/rooms-to-design.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import { buildHouse } from "../../../lib/house/house.ts";
import type { House } from "../../../lib/house/house.ts";
import { boxAround, cornersOf, footprint, overlaps } from "../../../lib/plan/box.ts";
import type { Box } from "../../../lib/plan/box.ts";
import { buildPlan } from "../../../lib/plan/build.ts";
import { asShown } from "../../../lib/plan/furniture/arrange.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { boundsOf } from "../../../lib/plan/geometry.ts";
import type { Bounds } from "../../../lib/plan/geometry.ts";

export type DesignRoom = RoomToDesign & { id: string; facts: RoomFacts };
export type DesignHome = { house: House; order: DesignOrder; rooms: DesignRoom[] };
type RoomFacts = {
  bounds: Bounds;
  outline: number[][];
  wallThickness: number;
  keepClear: Bounds[];
  windows: Bounds[];
  staying: { name: string; bounds: Bounds }[];
};
type Neighbour = { name: string; box: Box };

const CENTIMETRES = 100;
const USUAL_THICKNESS = 0.1;

export function openHome(order: DesignOrder): DesignHome {
  const house = buildHouse(order.floors.map((floor) => ({ ...floor, plan: buildPlan(floor.plan) })));
  const wanted = roomsToDesign(house, order.taste, order);
  const rooms = wanted.map((room, index) => ({
    ...room,
    id: `R${index + 1}`,
    facts: factsOf(house, room, staysOn(house, room, wanted, order.startOver)),
  }));
  return { house, order, rooms };
}

export function inCentimetres(metres: number): number {
  return Math.round(metres * CENTIMETRES) / CENTIMETRES;
}

function staysOn(house: House, { level }: RoomToDesign, wanted: RoomToDesign[], startOver: boolean): Neighbour[] {
  const floor = floorToArrange(house, level);
  const designed = new Set(wanted.filter((room) => room.level === level).map(({ index }) => index));
  return keptOn(house, level, designed, startOver).map((piece) => ({
    name: nameOf(piece, "m"),
    box: footprint(asShown(piece, floor)),
  }));
}

function factsOf(house: House, { level, room }: RoomToDesign, stays: Neighbour[]): RoomFacts {
  const { doors, windows } = limitsOn(house, level);
  const bounds = boundsOf(room.corners);
  const inside = boxAround(bounds, 0);
  const isNearby = (box: Box): boolean => overlaps(box, inside);
  const thicknesses = level.placed.walls
    .filter(({ start, end }) => isNearby(boxAround(boundsOf([start, end]), USUAL_THICKNESS / 2)))
    .map(({ thickness }) => thickness);
  return {
    bounds: rounded(bounds),
    outline: room.corners.map(({ x, z }) => [inCentimetres(x), inCentimetres(z)]),
    wallThickness: inCentimetres(Math.max(USUAL_THICKNESS, ...thicknesses)),
    keepClear: doors(room)
      .filter((box) => isNearby(box))
      .map((box) => boundsOfBox(box)),
    windows: windows.filter((box) => isNearby(box)).map((box) => boundsOfBox(box)),
    staying: stays.filter(({ box }) => isNearby(box)).map(({ name, box }) => ({ name, bounds: boundsOfBox(box) })),
  };
}

function boundsOfBox(box: Box): Bounds {
  return rounded(boundsOf(cornersOf(box)));
}

function rounded({ left, right, top, bottom }: Bounds): Bounds {
  return {
    left: inCentimetres(left),
    right: inCentimetres(right),
    top: inCentimetres(top),
    bottom: inCentimetres(bottom),
  };
}
