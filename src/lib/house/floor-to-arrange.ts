import type { Arrangement } from "../arrangement.ts";
import { cornersOf, outlineOf, wallBox } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import type { FloorToArrange } from "../plan/furniture/arrange.ts";
import type { Piece } from "../plan/furniture/catalog.ts";
import { patchOf } from "../plan/furniture/footing.ts";
import type { Footing, WallPart } from "../plan/furniture/footing.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Plan, Wall } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import { BODY_RADIUS } from "../plan/walk.ts";
import { wallPieces } from "../plan/walls.ts";
import { ceilingsOver } from "./ceilings-over.ts";
import { furnishByRules } from "./furnish-house.ts";
import type { House } from "./house.ts";
import { isOpenBelow } from "./level.ts";
import type { Level } from "./level.ts";
import { cornersOfSlab, outlinesOf } from "./shell.ts";
import { stairOpening } from "./stairs.ts";

const BESIDE_WALLS = 0.1;
const OUT_OF_DOORS = 1;
const SEAM = 0.1;
const BESIDE_JAMB = 0.1;

export function floorToArrange(house: House, level: Level): FloorToArrange {
  const { shift, arrangement: saved = null } = level;
  return {
    footing: footingOn(house, level),
    shift,
    saved,
    onShow: saved ?? arrangementOf(furnishByRules(house, level), shift),
  };
}

function arrangementOf(pieces: Piece[], shift: Spot): Arrangement {
  return {
    version: 1,
    pieces: pieces.map(({ type, at, angle }, index) => ({
      id: `${type}-${index + 1}`,
      kind: "simple",
      type,
      at: away(at, shift, -1),
      angle,
      placedBy: "rules",
    })),
  };
}

function footingOn({ levels, stairs }: House, level: Level): Footing {
  const { base, placed, holes } = level;
  const leadingUp = stairs.filter(({ bottom }) => bottom === base);
  const leadingDown = stairs.filter(({ top }) => top === base);
  const closed = leadingDown.filter(({ isOpen }) => !isOpen);
  const wallParts = placed.walls.flatMap((wall) => partsOf(wall));
  return {
    ceilings: ceilingsOver(levels, level),
    walls: wallParts.filter(({ bottom }) => bottom === 0).map(({ box }) => box),
    wallParts,
    stairs: [...leadingUp, ...closed].flatMap(({ ramps }) => ramps.map(({ box }) => box)),
    stairOpenings: leadingDown.filter(({ isOpen }) => isOpen).flatMap((stair) => stairOpening(stair)),
    floors: floorsOn(level).map((corners) => patchOf(corners)),
    fringes: fringesOf(placed).map((box) => patchOf(cornersOf(box))),
    holes: outlinesOf(holes).map((corners) => patchOf(corners)),
    doorways: placed.walls.flatMap((wall) => doorwaysIn(wall)),
    voids: placed.rooms.filter((room) => isOpenBelow(room)).map(({ corners }) => patchOf(corners)),
  };
}

function partsOf(wall: Wall): WallPart[] {
  return wallPieces(wall).map((piece) => ({
    box: wallBox(wall, piece),
    bottom: piece.bottom,
    top: piece.top,
    isSolid: piece.material === "wall",
  }));
}

function doorwaysIn(wall: Wall): Box[] {
  return wall.openings
    .filter(({ kind }) => kind === "door")
    .map(({ from, to }) => wallBox(wall, { from: from + BESIDE_JAMB, to: to - BESIDE_JAMB }, BODY_RADIUS * 2));
}

function floorsOn({ placed: { rooms, walls }, cover }: Level): Spot[][] {
  const seams = rooms.flatMap(({ corners }) => outlineOf(corners).edges.map((edge) => ({ ...edge, depth: SEAM })));
  return [
    ...cover.map((slab) => cornersOfSlab(slab)),
    ...rooms.map(({ corners }) => corners),
    ...[...seams, ...walls.map((wall) => wallBox(wall))].map((box) => cornersOf(box)),
  ];
}

function fringesOf({ walls }: Plan): Box[] {
  return walls.flatMap((wall) => [
    wallBox(wall, undefined, BESIDE_WALLS),
    ...wall.openings.filter(({ kind }) => kind !== "window").map((opening) => wallBox(wall, opening, OUT_OF_DOORS)),
  ]);
}
