import type { BufferGeometry } from "three";

import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import { box } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { handleBar } from "./grips.ts";
import { GAP, GLASS, REVEAL, SHADOW, surfacesOf } from "./surfaces.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

type Rect = { left: number; right: number; from: number; to: number };

const DOOR = inches(1.5);
const PLATE = 0.003;
const PANEL_SHARE = 0.2;
const VENT = { height: inches(1), slot: 0.006 };
const FRAME_SHARE = 0.16;
const HANDLE = { fromEdge: 0.03, share: 0.74 };
const DISPLAY = { share: 0.7, height: 0.026, fromTop: 0.03 };
const DISPLAY_GLOW = { color: "#7fb4c4", finish: "painted" } as const;

export function microwaveLayers(microwave: ApplianceToBuild): ApplianceLayers {
  const { width, height, depth, finish } = microwave;
  const { front, side, handle } = surfacesOf(finish);
  const face = depth / 2;
  const seam = width * (0.5 - PANEL_SHARE);
  const doorsTo = height - VENT.height;
  const deep = depth - DOOR - REVEAL;
  const door = { left: -width / 2, right: seam, from: 0, to: doorsTo };
  const panel = { left: seam, right: width / 2, from: 0, to: doorsTo };
  const reveal = box([width - GAP, height - GAP, REVEAL], [0, GAP / 2, face - DOOR - REVEAL / 2]);
  const grip = {
    x: seam - HANDLE.fromEdge,
    y: doorsTo / 2,
    length: doorsTo * HANDLE.share,
    isLevel: false,
  };
  return {
    body: [
      { ...side, parts: [box([width, height, deep], [0, 0, (deep - depth) / 2])] },
      { ...SHADOW, parts: [reveal, ...ventSlot(width, { height, face })] },
      { ...front, grain: "x", parts: [plate(door, face), ventPlate(width, { height, face })] },
      { ...GLASS, parts: [windowIn(door, face), plate(panel, face)] },
      displayIn(panel, face),
    ],
    grips: [{ ...handle, parts: handleBar(grip, face - PLATE) }],
  };
}

function plate({ left, right, from, to }: Rect, face: number): BufferGeometry {
  const deep = DOOR - PLATE;
  const middle = face - PLATE - deep / 2;
  return box([right - left - GAP, to - from - GAP, deep], [(left + right) / 2, from + GAP / 2, middle]);
}

function ventPlate(width: number, { height, face }: { height: number; face: number }): BufferGeometry {
  const deep = DOOR - PLATE;
  return box([width, VENT.height, deep], [0, height - VENT.height, face - PLATE - deep / 2]);
}

function ventSlot(width: number, { height, face }: { height: number; face: number }): BufferGeometry[] {
  return [1, 2].map((row) =>
    box([width * 0.92, VENT.slot, PLATE], [0, height - (VENT.height * row) / 3 - VENT.slot / 2, face - PLATE / 2]),
  );
}

function windowIn({ left, right, from, to }: Rect, face: number): BufferGeometry {
  const frame = (to - from) * FRAME_SHARE;
  const [inner, end] = [left + frame, right - HANDLE.fromEdge * 2];
  return box([end - inner, to - from - frame * 2, PLATE], [(inner + end) / 2, from + frame, face - PLATE / 2]);
}

function displayIn({ left, right, to }: Rect, face: number): Layer {
  const width = (right - left) * DISPLAY.share;
  const from = to - DISPLAY.fromTop - DISPLAY.height;
  return {
    ...DISPLAY_GLOW,
    parts: [box([width, DISPLAY.height, PLATE], [(left + right) / 2, from, face - PLATE / 2])],
  };
}
