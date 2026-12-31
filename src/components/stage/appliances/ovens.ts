import type { BufferGeometry } from "three";

import type { ApplianceFinish } from "../../../lib/plan/furniture/appliances.ts";
import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import type { Layer } from "../products/product-model.ts";
import { handleBar } from "./grips.ts";
import { grow, panel, sheet, sheetAround } from "./panel.ts";
import type { Rect } from "./panel.ts";
import { GAP, GLASS, RACK, surfacesOf, WINDOW } from "./surfaces.ts";
import type { ApplianceLayers } from "./surfaces.ts";

type Row = { from: number; to: number };
type Door = { face: number; thickness: number; finish: ApplianceFinish };
type Stretch = { x: number; width: number };

const TWO_OVENS_FROM = inches(42);
const LARGE_OVEN_SHARE = 0.62;
const DRAWER = 0.17;
const FRAME = { side: 0.045, top: 0.095, bottom: 0.045 };
const GLASS_BORDER = { side: 0.05, top: 0.035, bottom: 0.04 };
const BEHIND = { glass: 0.003, window: 0.008 };
const OVERLAP = 0.004;
const RACKS = { heights: [0.3, 0.64], wire: 0.0025, apart: 0.035, drop: 0.014, reach: 0.002 };
const HANDLE = { belowTop: 0.048, fromSide: 0.03 };

export function ovensOf({ width, from, to }: Row & { width: number }, door: Door): ApplianceLayers {
  const built = stretchesOf(width).map((stretch) => ovenIn(stretch, { from: from + DRAWER, to }, door));
  const drawer = panel(rectOf({ x: 0, width }, { from, to: from + DRAWER }), door);
  return {
    body: [{ ...surfacesOf(door.finish).front, grain: "x", parts: [drawer] }, ...built.flatMap(({ body }) => body)],
    grips: built.flatMap(({ grips }) => grips),
  };
}

export function countOvens(width: number): number {
  return stretchesOf(width).length;
}

export function ovenIn(stretch: Stretch, row: Row, { face, thickness, finish }: Door): ApplianceLayers {
  const { front, handle } = surfacesOf(finish);
  const door = rectOf(stretch, row);
  const glass = within(door, FRAME);
  const grip = {
    x: stretch.x,
    y: door.to - HANDLE.belowTop,
    length: stretch.width - GAP - HANDLE.fromSide * 2,
    isLevel: true,
  };
  return {
    body: [
      { ...front, grain: "x", parts: [panel(door, { face, thickness, opening: glass })] },
      ...ovenWindow(glass, face),
    ],
    grips: [{ ...handle, parts: handleBar(grip, face) }],
  };
}

function ovenWindow(glass: Rect, face: number): Layer[] {
  const window = within(glass, GLASS_BORDER);
  const behind = face - BEHIND.window;
  return [
    { ...GLASS, parts: sheetAround(grow(glass, OVERLAP), window, face - BEHIND.glass) },
    { ...WINDOW, parts: [sheet(grow(window, OVERLAP), behind)] },
    { ...RACK, parts: RACKS.heights.flatMap((share) => rackAt(window, share, behind + RACKS.reach)) },
  ];
}

function rackAt({ left, right, from, to }: Rect, share: number, z: number): BufferGeometry[] {
  const { wire, apart, drop } = RACKS;
  const top = from + (to - from) * share;
  const width = right - left;
  const count = Math.floor(width / apart);
  const upright = Array.from({ length: count }, (_, index) => {
    const x = left + (width * (index + 0.5)) / count;
    return sheet({ left: x - wire / 2, right: x + wire / 2, from: top - drop, to: top }, z);
  });
  return [
    sheet({ left, right, from: top, to: top + wire }, z),
    sheet({ left, right, from: top - drop - wire, to: top - drop }, z),
    ...upright,
  ];
}

function within({ left, right, from, to }: Rect, frame: { side: number; top: number; bottom: number }): Rect {
  return { left: left + frame.side, right: right - frame.side, from: from + frame.bottom, to: to - frame.top };
}

function rectOf({ x, width }: Stretch, { from, to }: Row): Rect {
  const half = (width - GAP) / 2;
  return { left: x - half, right: x + half, from: from + GAP / 2, to: to - GAP / 2 };
}

function stretchesOf(width: number): Stretch[] {
  if (width < TWO_OVENS_FROM) {
    return [{ x: 0, width }];
  }
  const large = width * LARGE_OVEN_SHARE;
  const small = width - large;
  return [
    { x: (large - width) / 2, width: large },
    { x: (width - small) / 2, width: small },
  ];
}
