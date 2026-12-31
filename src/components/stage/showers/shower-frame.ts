import type { BufferGeometry } from "three";

import type { ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import { frontOf, gapBehind, insideOf, POST } from "../../../lib/plan/furniture/shower-layout.ts";
import type { Stretch } from "../../../lib/plan/furniture/shower-layout.ts";
import { handleBar } from "../appliances/grips.ts";
import { box, roller } from "../products/part-shapes.ts";
import { GLASS, RAIL, TRAY_TOP } from "./shower-layout.ts";

const HANDLE = { y: 1.05, length: 0.36, fromEdge: 0.07 };
const HINGE = { width: 0.055, height: 0.08, depth: 0.03, heights: [0.32, 1.6] };
const WHEEL = { radius: 0.024, depth: 0.012, fromEdge: 0.1, below: 0.055 };
export const SLIDING_RAIL = 0.046;

export function frameParts(shower: ShownShower): BufferGeometry[] {
  return [...posts(shower), ...sideRails(shower), ...frontRails(shower), ...doorParts(shower)];
}

function posts(shower: ShownShower): BufferGeometry[] {
  const { from, to, back, front } = insideOf(shower);
  const isFree = (side: "back" | "left" | "right"): boolean => gapBehind(shower, side) === null;
  const [left, right] = [from + POST / 2, to - POST / 2];
  const behind = back + POST / 2;
  const spots: [number, number][] = [
    [left, front],
    [right, front],
    ...atCorner(isFree("back") || isFree("left"), left, behind),
    ...atCorner(isFree("back") || isFree("right"), right, behind),
  ];
  return spots.map(([x, z]) => box([POST, shower.height - TRAY_TOP, POST], [x, TRAY_TOP, z]));
}

function atCorner(isFree: boolean, x: number, z: number): [number, number][] {
  return isFree ? [[x, z]] : [];
}

function sideRails(shower: ShownShower): BufferGeometry[] {
  const { width, height, depth } = shower;
  const { from, to, back, front } = insideOf(shower);
  const reach = front - back;
  const beside = (x: number): BufferGeometry[] => railsAt([POST * 0.8, reach], [x, (front + back) / 2], height);
  return [
    ...(gapBehind(shower, "left") === null ? beside((POST - width) / 2) : []),
    ...(gapBehind(shower, "right") === null ? beside((width - POST) / 2) : []),
    ...(gapBehind(shower, "back") === null
      ? railsAt([to - from, POST * 0.8], [(from + to) / 2, (POST - depth) / 2], height)
      : []),
  ];
}

function railsAt(
  [across, deep]: [number, number],
  [x, z]: [number, number],
  height: number,
): [BufferGeometry, BufferGeometry] {
  return [box([across, RAIL.bottom, deep], [x, TRAY_TOP, z]), box([across, RAIL.top, deep], [x, height - RAIL.top, z])];
}

function frontRails(shower: ShownShower): BufferGeometry[] {
  const { from, to, front } = insideOf(shower);
  const { fixed } = frontOf(shower);
  const isSliding = shower.entrance === "sliding";
  const deep = isSliding ? SLIDING_RAIL : POST * 0.8;
  const [onTray, above] = railsAt([to - from, deep], [(from + to) / 2, front], shower.height);
  if (isSliding) {
    return [onTray, above];
  }
  return fixed ? [above, ...underPanel(fixed, front)] : [above];
}

function underPanel({ from, to }: Stretch, z: number): BufferGeometry[] {
  return [box([to - from, RAIL.bottom, POST * 0.8], [(from + to) / 2, TRAY_TOP, z])];
}

export function doorParts(shower: ShownShower): BufferGeometry[] {
  const { door, apart } = frontOf(shower);
  if (!door) {
    return [];
  }
  const { front } = insideOf(shower);
  const face = front + apart + GLASS / 2;
  const opensOnRight = shower.fixedSide === "left";
  const x = opensOnRight ? door.to - HANDLE.fromEdge : door.from + HANDLE.fromEdge;
  const handle = handleBar({ x, y: HANDLE.y, length: HANDLE.length, isLevel: false }, face);
  if (shower.entrance === "sliding") {
    return [...handle, ...wheels(door, shower.height - RAIL.top - WHEEL.below, face)];
  }
  const { width, height, depth, heights } = HINGE;
  const hinge = opensOnRight ? door.from + width / 2 : door.to - width / 2;
  return [...handle, ...heights.map((y) => box([width, height, depth], [hinge, y, front]))];
}

function wheels({ from, to }: Stretch, y: number, face: number): BufferGeometry[] {
  const { radius, depth, fromEdge } = WHEEL;
  return [from + fromEdge, to - fromEdge].map((x) => roller([depth, radius], [x, y, face + depth / 2]));
}
