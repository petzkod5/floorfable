import type { ArrangedPiece } from "../../src/lib/arrangement.ts";
import { FIRST_CABINET, inches, refit, sizeFor } from "../../src/lib/plan/furniture/cabinets.ts";
import type { CabinetType } from "../../src/lib/plan/furniture/cabinets.ts";
import { newCabinetPiece } from "../../src/lib/plan/furniture/new-piece.ts";
import type { Spot } from "../../src/lib/plan/geometry.ts";

export const MOST_CABINETS = 40;
export const CABINET_TO_MOVE: Spot = { x: 0, z: 2.6 };

const WIDTH = inches(24);
const ALONG_THE_WALL: CabinetType[] = ["tall", "base", "drawer-base", "drawer-base", "base", "tall"];
const IN_THE_ISLAND: CabinetType[] = ["base", "drawer-base", "base", "drawer-base", "base"];
const KITCHENS_FROM_THE_MIDDLE = [-3.048, 3.048];
const ISLAND_FROM_THE_WALL = 2.5;

export function placeCabinets(count: number, northWall: number): ArrangedPiece[] {
  const all = [
    cabinetAt("tall", CABINET_TO_MOVE),
    ...KITCHENS_FROM_THE_MIDDLE.flatMap((middle) => kitchenAt({ x: middle, z: northWall })),
  ];
  return all.slice(0, count);
}

function kitchenAt({ x: middle, z: wall }: Spot): ArrangedPiece[] {
  const hanging = ALONG_THE_WALL.map((type) => (type === "tall" ? null : "wall"));
  const island = wall + ISLAND_FROM_THE_WALL;
  return [
    ...rowOf(ALONG_THE_WALL, { x: middle, z: wall }),
    ...rowOf(hanging, { x: middle, z: wall }),
    ...rowOf(IN_THE_ISLAND, { x: middle, z: island }),
    ...rowOf(IN_THE_ISLAND, { x: middle, z: island }, Math.PI),
  ];
}

function rowOf(types: (CabinetType | null)[], { x: middle, z: back }: Spot, angle = 0): ArrangedPiece[] {
  return types.flatMap((type, index) => {
    if (type === null) {
      return [];
    }
    const x = middle + (index - (types.length - 1) / 2) * WIDTH;
    const out = (sizeOf(type).depth / 2) * Math.cos(angle);
    return [cabinetAt(type, { x, z: back + out }, angle)];
  });
}

function cabinetAt(type: CabinetType, at: Spot, angle = 0): ArrangedPiece {
  return { ...newCabinetPiece(refit(FIRST_CABINET, type, sizeOf(type))), at, angle };
}

function sizeOf(type: CabinetType): typeof FIRST_CABINET.size {
  return sizeFor(type, { width: WIDTH, height: inches(30), depth: inches(24) });
}
