import { ExtrudeGeometry, Shape, Vector2 } from "three";
import type { BufferGeometry } from "three";

import { depthOfNeighbors, hangs } from "../../../lib/plan/furniture/cabinets.ts";
import type { Hinge } from "../../../lib/plan/furniture/cabinets.ts";
import { box, finishPart } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { DOOR, frontPanels } from "./front-panels.ts";
import { cornerDoor, toeKickOf } from "./fronts.ts";
import type { Front } from "./fronts.ts";
import { handleOn } from "./handles.ts";
import { REVEAL, SHADOW, STEEL, surface, toeKickSurface } from "./surfaces.ts";
import type { Cabinet } from "./surfaces.ts";

type Row = { from: number; to: number };
type TurnedDoor = { front: Front; face: number; turn: number; hasHandle: boolean };
type Corner = { bodies: BufferGeometry[]; kicks: BufferGeometry[]; doors: TurnedDoor[] };

const BEHIND_DOOR = DOOR + REVEAL.depth;

export function cornerLayers(cabinet: Cabinet): Layer[] {
  const { door, color, handle } = cabinet.style;
  const { bodies, kicks, doors } = hangs(cabinet.type) ? diagonalCorner(cabinet) : innerCorner(cabinet);
  const panels = doors.map(({ front, face, turn }) => {
    const { upright, level } = frontPanels(front, door, face);
    return { upright: turned(upright, turn), level: turned(level, turn) };
  });
  return [
    { ...surface(color), parts: bodies },
    { ...toeKickSurface(color), parts: kicks },
    { color: SHADOW, finish: "painted", parts: doors.flatMap((one) => turned([revealBehind(one)], one.turn)) },
    { ...surface(color), parts: panels.flatMap(({ upright }) => upright) },
    { ...surface(color), grain: "x", parts: panels.flatMap(({ level }) => level) },
    {
      color: STEEL,
      finish: "metal",
      parts: doors.flatMap(({ front, face, turn, hasHandle }) =>
        hasHandle ? turned(handleOn(front, handle, face), turn) : [],
      ),
    },
  ];
}

function innerCorner({ type, size: { width, height }, hinge }: Cabinet): Corner {
  const deep = depthOfNeighbors(type);
  const kick = toeKickOf(type);
  const row = { from: kick.height, to: height };
  const face = deep - width / 2;
  const doorOn = (x: number): Front => cornerDoor({ x, width: width - deep }, row, { hinge, handleAt: "top" });
  const hasHandle = (side: Hinge): boolean => hinge === side;
  return {
    bodies: bothArms(width, deep - BEHIND_DOOR, row),
    kicks: bothArms(width, deep - kick.depth, { from: 0, to: kick.height }),
    doors: [
      { front: doorOn(deep / 2), face, turn: 0, hasHandle: hasHandle("left") },
      { front: doorOn(-deep / 2), face, turn: Math.PI / 2, hasHandle: hasHandle("right") },
    ],
  };
}

function bothArms(width: number, deep: number, { from, to }: Row): BufferGeometry[] {
  const middle = (deep - width) / 2;
  return [
    box([width, to - from, deep], [0, from, middle]),
    box([deep, to - from, width - deep], [middle, from, deep / 2]),
  ];
}

function diagonalCorner({ type, size: { width, height }, hinge }: Cabinet): Corner {
  const deep = depthOfNeighbors(type);
  const front = cornerDoor(
    { x: 0, width: (width - deep) * Math.SQRT2 },
    { from: 0, to: height },
    { hinge, handleAt: "bottom" },
  );
  return {
    bodies: [cutOffBody(width, deep - BEHIND_DOOR * Math.SQRT2, height)],
    kicks: [],
    doors: [{ front, face: deep / Math.SQRT2, turn: Math.PI / 4, hasHandle: true }],
  };
}

function cutOffBody(width: number, side: number, height: number): BufferGeometry {
  const half = width / 2;
  const outline = new Shape([
    new Vector2(-half, half),
    new Vector2(-half, -half),
    new Vector2(side - half, -half),
    new Vector2(half, half - side),
    new Vector2(half, half),
  ]);
  return finishPart(new ExtrudeGeometry(outline, { depth: height, bevelEnabled: false }), [0, 0, 0], {
    tilt: -Math.PI / 2,
  });
}

function revealBehind({ front: { x, bottom, width, height }, face }: TurnedDoor): BufferGeometry {
  return box(
    [width - REVEAL.inset, height - REVEAL.inset, REVEAL.depth],
    [x, bottom + REVEAL.inset / 2, face - DOOR - REVEAL.depth / 2],
  );
}

function turned(parts: BufferGeometry[], turn: number): BufferGeometry[] {
  return parts.map((part) => part.rotateY(turn));
}
