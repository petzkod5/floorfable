import { CylinderGeometry } from "three";
import type { BufferGeometry } from "three";

import { box, finishPart } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";
import type { Layer } from "../products/product-model.ts";
import { clockLayer } from "./clock.ts";
import { keyMarks } from "./controls.ts";
import { panel } from "./panel.ts";
import type { Rect } from "./panel.ts";
import { GLASS, PRINT, RACK, SHADOW, TRIM } from "./surfaces.ts";

const SIZE = { height: 0.36, widest: 0.21, share: 0.6 };
const MIDDLE_SHARE = 0.6;
const CONTROLS = 0.1;
const BORDER = 0.012;
const NICHE_DEPTH = 0.048;
const LINING = 0.002;
const CLOCK = 0.02;
const SPOUT = { radius: 0.011, height: 0.03 };
const PADDLE = { width: 0.045, height: 0.09, thickness: 0.006, fromTop: 0.035 };
const ABOVE_GLASS = 0.001;

export function dispenserIn(door: Rect): Rect {
  const x = (door.left + door.right) / 2;
  const half = Math.min(SIZE.widest, (door.right - door.left) * SIZE.share) / 2;
  const y = door.from + (door.to - door.from) * MIDDLE_SHARE;
  return { left: x - half, right: x + half, from: y - SIZE.height / 2, to: y + SIZE.height / 2 };
}

export function dispenserLayers(place: Rect, face: number): Layer[] {
  const { left, right, from, to } = place;
  const niche = { left: left + BORDER, right: right - BORDER, from: from + BORDER, to: to - CONTROLS };
  const x = (left + right) / 2;
  const middle = (niche.to + to) / 2;
  const front = face + ABOVE_GLASS;
  return [
    { ...GLASS, parts: [panel(place, { face, thickness: NICHE_DEPTH, round: 0.003, opening: niche })] },
    { ...TRIM, parts: liningOf(niche, face) },
    { ...SHADOW, parts: [spoutIn(niche, face)] },
    { ...RACK, parts: [paddleIn(niche, face), trayIn(niche, face)] },
    clockLayer([x, middle + CLOCK, front], CLOCK),
    {
      ...PRINT,
      parts: keyMarks([x, middle - CLOCK, front], { columns: 4, rows: 1, apart: [0.034, 0], size: [0.012, 0.004] }),
    },
  ];
}

function liningOf({ left, right, from, to }: Rect, face: number): BufferGeometry[] {
  const [width, height, x] = [right - left, to - from, (left + right) / 2];
  const deep = NICHE_DEPTH - LINING;
  const z = face - LINING - deep / 2;
  return [
    box([width, height, LINING], [x, from, face - NICHE_DEPTH]),
    box([width, LINING, deep], [x, from - LINING, z]),
    box([width, LINING, deep], [x, to, z]),
    ...onBothSides((side) => [box([LINING, height, deep], [x + (side * (width + LINING)) / 2, from, z])]),
  ];
}

function spoutIn({ left, right, to }: Rect, face: number): BufferGeometry {
  const { radius, height } = SPOUT;
  const spout = new CylinderGeometry(radius, radius * 0.8, height, 12);
  return finishPart(spout, [(left + right) / 2, to - height / 2, face - NICHE_DEPTH / 2]);
}

function paddleIn({ left, right, to }: Rect, face: number): BufferGeometry {
  const { width, height, thickness, fromTop } = PADDLE;
  return box([width, height, thickness], [(left + right) / 2, to - fromTop - height, face - NICHE_DEPTH + thickness]);
}

function trayIn({ left, right, from }: Rect, face: number): BufferGeometry {
  const deep = NICHE_DEPTH * 0.7;
  return box([(right - left) * 0.9, 0.003, deep], [(left + right) / 2, from, face - NICHE_DEPTH / 2]);
}
