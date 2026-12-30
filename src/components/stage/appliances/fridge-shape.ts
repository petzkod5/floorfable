import { doorSeam } from "../../../lib/plan/furniture/appliances.ts";
import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import type { Hinge } from "../../../lib/plan/furniture/cabinets.ts";
import { box } from "../products/part-shapes.ts";
import { handleBar } from "./grips.ts";
import type { Handle } from "./grips.ts";
import { GAP, REVEAL, SHADOW, surfacesOf } from "./surfaces.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

type Row = { from: number; to: number };
type HandleAt = "top" | "middle" | "bottom";
type Front = Row & { left: number; right: number; handle: Handle };

const DOOR = { thickness: inches(2.5), round: 0.007 };
const GRILLE = inches(3);
const FREEZER_ON_TOP_FROM = 0.68;
const FREEZER_BELOW_TO = 0.36;
const HANDLE = { longest: 0.75, share: 0.6, fromSide: 0.045, fromEnd: 0.05, belowTop: 0.07 };

export function fridgeLayers(fridge: ApplianceToBuild): ApplianceLayers {
  const { width, height, depth, finish } = fridge;
  const { front, side, handle } = surfacesOf(finish);
  const face = depth / 2;
  const deep = depth - DOOR.thickness - REVEAL;
  const fronts = frontsOf(fridge);
  const doors = fronts.map(({ left, right, from, to }) =>
    box(
      [right - left - GAP, to - from - GAP, DOOR.thickness],
      [(left + right) / 2, from + GAP / 2, face - DOOR.thickness / 2],
      { round: DOOR.round },
    ),
  );
  const reveal = box([width - GAP, height - GAP, REVEAL], [0, GAP / 2, face - DOOR.thickness - REVEAL / 2]);
  return {
    body: [
      { ...side, parts: [box([width, height, deep], [0, 0, (deep - depth) / 2])] },
      { ...SHADOW, parts: [reveal] },
      { ...front, grain: "y", parts: doors },
    ],
    grips: [{ ...handle, parts: fronts.flatMap((one) => handleBar(one.handle, face)) }],
  };
}

function frontsOf({ appliance, width, height, hinge = "left" }: ApplianceToBuild): Front[] {
  const seam = doorSeam(appliance, width);
  if (appliance === "side-by-side-fridge") {
    return pair(width, seam ?? 0, { from: GRILLE, to: height }, "middle");
  }
  if (appliance === "top-freezer-fridge") {
    const split = height * FREEZER_ON_TOP_FROM;
    return [
      door(width, { from: GRILLE, to: split }, hinge, "top"),
      door(width, { from: split, to: height }, hinge, "bottom"),
    ];
  }
  const split = height * FREEZER_BELOW_TO;
  const above = { from: split, to: height };
  const doors = seam === null ? [door(width, above, hinge, "bottom")] : pair(width, seam, above, "bottom");
  return [drawer(width, { from: GRILLE, to: split }), ...doors];
}

function drawer(width: number, row: Row): Front {
  const handle = { x: 0, y: row.to - HANDLE.belowTop, length: width * 0.8, isLevel: true };
  return { ...row, left: -width / 2, right: width / 2, handle };
}

function door(width: number, row: Row, hinge: Hinge, handleAt: HandleAt): Front {
  const half = width / 2;
  return { ...row, left: -half, right: half, handle: upright([-half, half], row, hinge, handleAt) };
}

function pair(width: number, seam: number, row: Row, handleAt: HandleAt): Front[] {
  const half = width / 2;
  return [
    { ...row, left: -half, right: seam, handle: upright([-half, seam], row, "left", handleAt) },
    { ...row, left: seam, right: half, handle: upright([seam, half], row, "right", handleAt) },
  ];
}

function upright([left, right]: [number, number], { from, to }: Row, hinge: Hinge, handleAt: HandleAt): Handle {
  const length = Math.min(HANDLE.longest, (to - from) * HANDLE.share);
  const fromEnd = HANDLE.fromEnd + length / 2;
  const heights = { top: to - fromEnd, middle: (from + to) / 2, bottom: from + fromEnd };
  const x = hinge === "left" ? right - HANDLE.fromSide : left + HANDLE.fromSide;
  return { x, y: heights[handleAt], length, isLevel: false };
}
