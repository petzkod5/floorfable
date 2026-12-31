import { hasOneMirror } from "../../../lib/plan/furniture/cabinets.ts";
import type { Size } from "../../../lib/plan/furniture/catalog.ts";
import { box } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { BEHIND_DOOR, DOOR, REVEAL, SHADOW, STEEL, surface } from "./surfaces.ts";
import type { Cabinet } from "./surfaces.ts";

type MirroredDoor = { x: number; width: number; bottom: number; height: number; opensAt: -1 | 1 };
export type CabinetPane = { x: number; y: number; z: number; width: number; height: number; depth: number };

const GAP = 0.003;
const GLASS = 0.004;
const EDGE = 0.002;
const PULL = { width: 0.009, height: 0.05, up: 0.04, reach: 0.008 };
const IN_FRONT_OF_DOOR = PULL.reach + GLASS;

export function mirroredLayers(cabinet: Cabinet): Layer[] {
  const { size, hinge, style } = cabinet;
  const { width, height, depth } = size;
  const face = depth / 2 - IN_FRONT_OF_DOOR;
  const deep = depth - IN_FRONT_OF_DOOR - BEHIND_DOOR;
  const inside = [width - REVEAL.inset * 2, height - REVEAL.inset * 2, REVEAL.depth] as const;
  const doors = doorsOn(size, hinge);
  return [
    { ...surface(style.color), parts: [box([width, height, deep], [0, 0, (deep - depth) / 2])] },
    {
      color: SHADOW,
      finish: "painted",
      parts: [box([...inside], [0, REVEAL.inset, face - DOOR - REVEAL.depth / 2])],
    },
    {
      ...surface(style.color),
      parts: doors.map((door) => box([door.width, door.height, DOOR], [door.x, door.bottom, face - DOOR / 2])),
    },
    { color: STEEL, finish: "metal", parts: doors.map((door) => pullOn(door, face)) },
  ];
}

export function mirrorPanes(size: Size, hinge: Cabinet["hinge"]): CabinetPane[] {
  return doorsOn(size, hinge).map(({ x, width, bottom, height }) => ({
    x,
    y: bottom + height / 2,
    z: size.depth / 2 - PULL.reach - GLASS / 2,
    width: width - EDGE * 2,
    height: height - EDGE * 2,
    depth: GLASS,
  }));
}

function doorsOn({ width, height }: Size, hinge: Cabinet["hinge"]): MirroredDoor[] {
  const row = { bottom: GAP / 2, height: height - GAP };
  if (hasOneMirror({ width })) {
    return [{ ...row, x: 0, width: width - GAP, opensAt: hinge === "left" ? 1 : -1 }];
  }
  const half = { ...row, width: width / 2 - GAP };
  return [
    { ...half, x: -width / 4, opensAt: 1 },
    { ...half, x: width / 4, opensAt: -1 },
  ];
}

function pullOn({ x, width, bottom, opensAt }: MirroredDoor, face: number): ReturnType<typeof box> {
  const side = x + (opensAt * (width - PULL.width)) / 2;
  return box([PULL.width, PULL.height, IN_FRONT_OF_DOOR], [side, bottom + PULL.up, face + IN_FRONT_OF_DOOR / 2]);
}
