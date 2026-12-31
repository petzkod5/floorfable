import type { BufferGeometry } from "three";

import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import { box } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { clockLayer } from "./clock.ts";
import { keyMarks } from "./controls.ts";
import { handleBar } from "./grips.ts";
import { grow, panel, sheet, sheetAround } from "./panel.ts";
import type { Rect } from "./panel.ts";
import { GAP, GLASS, PRINT, REVEAL, SHADOW, surfacesOf, WINDOW } from "./surfaces.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

type Front = { width: number; height: number; face: number };

const DOOR = inches(1.5);
const PANEL_SHARE = 0.2;
const VENT = { height: inches(1.25), slots: 3, slot: 0.004, reach: 0.0005, share: 0.94 };
const FRAME_SHARE = 0.1;
const BORDER_SHARE = 0.09;
const BEHIND = { glass: 0.003, window: 0.006 };
const OVERLAP = 0.003;
const HANDLE = { fromEdge: 0.03, share: 0.8 };
const CLOCK = { share: 0.15, fromTop: 0.13 };
const KEYS = { columns: 3, rows: 5, across: 0.25, up: 0.125, from: 0.42 };

export function microwaveLayers(
  microwave: Pick<ApplianceToBuild, "width" | "height" | "depth" | "finish">,
): ApplianceLayers {
  const { width, height, depth, finish } = microwave;
  const { front, side, handle } = surfacesOf(finish);
  const face = depth / 2;
  const seam = width * (0.5 - PANEL_SHARE);
  const doorsTo = height - VENT.height;
  const deep = depth - DOOR - REVEAL;
  const door = grow({ left: -width / 2, right: seam, from: 0, to: doorsTo }, -GAP / 2);
  const keypad = grow({ left: seam, right: width / 2, from: 0, to: doorsTo }, -GAP / 2);
  const glass = glassIn(door);
  const reveal = box([width - GAP * 3, height - GAP * 2, REVEAL], [0, GAP, face - DOOR - REVEAL / 2]);
  const grip = { x: seam - HANDLE.fromEdge, y: doorsTo / 2, length: doorsTo * HANDLE.share, isLevel: false };
  return {
    body: [
      { ...side, parts: [box([width, height, deep], [0, 0, (deep - depth) / 2])] },
      { ...SHADOW, parts: [reveal, ...ventSlots({ width, height, face })] },
      {
        ...front,
        grain: "x",
        parts: [panel(door, { face, thickness: DOOR, opening: glass }), ventPlate({ width, height, face })],
      },
      ...windowIn(glass, face),
      { ...GLASS, parts: [panel(keypad, { face: face - OVERLAP / 3, thickness: DOOR - BEHIND.glass })] },
      ...keysOn(keypad, face),
    ],
    grips: [{ ...handle, parts: handleBar(grip, face) }],
  };
}

function glassIn({ left, right, from, to }: Rect): Rect {
  const frame = (to - from) * FRAME_SHARE;
  return { left: left + frame, right: right - HANDLE.fromEdge * 2, from: from + frame, to: to - frame };
}

function windowIn(glass: Rect, face: number): Layer[] {
  const window = grow(glass, (glass.from - glass.to) * BORDER_SHARE);
  return [
    { ...GLASS, parts: sheetAround(grow(glass, OVERLAP), window, face - BEHIND.glass) },
    { ...WINDOW, parts: [sheet(grow(window, OVERLAP), face - BEHIND.window)] },
  ];
}

function ventPlate({ width, height, face }: Front): BufferGeometry {
  const half = width / 2;
  return panel({ left: -half, right: half, from: height - VENT.height, to: height }, { face, thickness: DOOR });
}

function ventSlots({ width, height, face }: Front): BufferGeometry[] {
  return Array.from({ length: VENT.slots }, (_, index) =>
    box(
      [width * VENT.share, VENT.slot, VENT.reach],
      [0, height - (VENT.height * (index + 1)) / (VENT.slots + 1) - VENT.slot / 2, face + VENT.reach / 2],
    ),
  );
}

function keysOn({ left, right, from, to }: Rect, face: number): Layer[] {
  const [width, height, x] = [right - left, to - from, (left + right) / 2];
  const keys = {
    columns: KEYS.columns,
    rows: KEYS.rows,
    apart: [width * KEYS.across, height * KEYS.up] as [number, number],
    size: [width * 0.09, height * 0.022] as [number, number],
  };
  return [
    clockLayer([x, to - height * CLOCK.fromTop, face], width * CLOCK.share),
    { ...PRINT, parts: keyMarks([x, from + height * KEYS.from, face], keys) },
  ];
}
