import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import { toeKickOf } from "../cabinets/fronts.ts";
import { box } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { clockLayer } from "./clock.ts";
import { keyMarks } from "./controls.ts";
import { handleBar } from "./grips.ts";
import { panel } from "./panel.ts";
import { GAP, GLASS, PRINT, REVEAL, SHADOW, surfacesOf, TRIM } from "./surfaces.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

const DOOR = inches(1.75);
const STRIP = 0.055;
const CROWN = 0.003;
const HANDLE = { belowTop: 0.055, share: 0.84 };
const CLOCK = 0.014;
const KEYS = { columns: 4, rows: 1, share: 0.27, size: [0.01, 0.003], apart: 0.028 } as const;
const KICK_PLATE = { fromFloor: 0.012, thickness: 0.004 };
const ABOVE_GLASS = 0.001;

export function dishwasherLayers({ width, height, depth, finish }: ApplianceToBuild): ApplianceLayers {
  const { front, side, handle } = surfacesOf(finish);
  const kick = toeKickOf("base");
  const [face, half, tall] = [depth / 2, (width - GAP) / 2, height - kick.height];
  const [deep, kickDeep] = [depth - DOOR - REVEAL, depth - kick.depth];
  const doorTo = height - STRIP;
  const across = { left: -half, right: half };
  const door = panel({ ...across, from: kick.height, to: doorTo - GAP }, { face, thickness: DOOR, crown: CROWN });
  const strip = panel({ ...across, from: doorTo, to: height }, { face, thickness: DOOR, round: 0.003 });
  const reveal = box([width - GAP * 3, tall - GAP, REVEAL], [0, kick.height, face - DOOR - REVEAL / 2]);
  const { fromFloor, thickness } = KICK_PLATE;
  const kickPlate = box(
    [width - GAP, kick.height - fromFloor * 2, thickness],
    [0, fromFloor, face - kick.depth + thickness / 2],
  );
  const grip = { x: 0, y: doorTo - HANDLE.belowTop, length: width * HANDLE.share, isLevel: true };
  return {
    body: [
      { ...side, parts: [box([width, tall, deep], [0, kick.height, (deep - depth) / 2])] },
      { ...SHADOW, parts: [box([width, kick.height, kickDeep], [0, 0, (kickDeep - depth) / 2]), reveal] },
      { ...TRIM, parts: [kickPlate] },
      { ...front, grain: "x", parts: [door] },
      { ...GLASS, parts: [strip] },
    ],
    grips: [{ ...handle, parts: handleBar(grip, face - CROWN) }, ...controls(width, doorTo + STRIP / 2, face)],
  };
}

function controls(width: number, y: number, face: number): Layer[] {
  const { columns, rows, share, size, apart } = KEYS;
  const keys = { columns, rows, apart: [apart, 0] as [number, number], size: [...size] as [number, number] };
  const front = face + ABOVE_GLASS;
  return [
    clockLayer([0, y, front], CLOCK),
    { ...PRINT, parts: [-share, share].flatMap((side) => keyMarks([side * width, y, front], keys)) },
  ];
}
