import { doorSeam } from "../../../lib/plan/furniture/appliances.ts";
import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import type { Hinge } from "../../../lib/plan/furniture/cabinets.ts";
import { box } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";
import type { Layer } from "../products/product-model.ts";
import { dispenserIn, dispenserLayers } from "./dispenser.ts";
import { handleBar } from "./grips.ts";
import type { Handle } from "./grips.ts";
import { grow, panel, setback } from "./panel.ts";
import { GAP, REVEAL, SHADOW, surfacesOf, TRIM } from "./surfaces.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

type Row = { from: number; to: number };
type HandleAt = "top" | "middle" | "bottom";
type Front = Row & { left: number; right: number; handle: Handle };

const DOOR = { thickness: inches(2.5), round: 0.009, crown: 0.014 };
const DISPENSER_OVERLAP = 0.004;
const SEAL_INSET = 0.008;
const HINGE = { width: 0.07, height: 0.016, depth: 0.09 };
const SLATS = { count: 4, from: 0.014, apart: 0.015, height: 0.007, reach: 0.012 };
const GRILLE = inches(3);
const FREEZER_ON_TOP_FROM = 0.68;
const FREEZER_BELOW_TO = 0.36;
const HANDLE = { longest: 0.75, share: 0.6, fromSide: 0.045, fromEnd: 0.05, belowTop: 0.07 };

export function fridgeLayers(fridge: ApplianceToBuild): ApplianceLayers {
  const { appliance, finish, depth } = fridge;
  const { front, handle } = surfacesOf(finish);
  const face = depth / 2;
  const fronts = frontsOf(fridge);
  const watered = appliance === "side-by-side-fridge" ? fronts.slice(0, 1) : [];
  const doors = fronts.map((one) => {
    const opening = watered.includes(one) ? { opening: grow(dispenserIn(one), -DISPENSER_OVERLAP) } : {};
    return panel(grow(one, -GAP / 2), { ...DOOR, face, ...opening });
  });
  return {
    body: [
      ...caseLayers(fridge),
      { ...front, grain: "y", parts: doors },
      ...watered.flatMap((one) => dispenserLayers(dispenserIn(one), face)),
    ],
    grips: [{ ...handle, parts: fronts.flatMap((one) => handleBar(one.handle, faceBehind(one, face))) }],
  };
}

function faceBehind({ left, right, handle }: Front, face: number): number {
  const share = handle.isLevel ? 1 : (handle.x * 2 - left - right) / (right - left);
  return face - setback(share, DOOR.crown);
}

function caseLayers({ width, height, depth, finish }: ApplianceToBuild): Layer[] {
  const deep = depth - DOOR.thickness - REVEAL;
  const behindDoors = depth / 2 - DOOR.thickness;
  const wide = width - SEAL_INSET * 2;
  const top = height - HINGE.height;
  const slats = Array.from({ length: SLATS.count }, (_, index) =>
    box([wide, SLATS.height, SLATS.reach], [0, SLATS.from + index * SLATS.apart, behindDoors + SLATS.reach / 2]),
  );
  const hinges = onBothSides((side) => [
    box(
      [HINGE.width, HINGE.height, HINGE.depth],
      [(side * (wide - HINGE.width)) / 2, top, behindDoors - HINGE.depth / 2],
    ),
  ]);
  return [
    { ...surfacesOf(finish).side, parts: [box([width, top, deep], [0, 0, (deep - depth) / 2])] },
    { ...SHADOW, parts: [box([wide, top - SEAL_INSET, REVEAL], [0, GAP / 2, behindDoors - REVEAL / 2])] },
    { ...TRIM, parts: [...slats, ...hinges] },
  ];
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
