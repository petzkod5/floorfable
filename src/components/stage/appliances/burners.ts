import { CylinderGeometry, RingGeometry, TorusGeometry } from "three";
import type { BufferGeometry } from "three";

import type { RangeTop } from "../../../lib/plan/furniture/appliances.ts";
import { burnerSpots } from "../../../lib/plan/furniture/burner-spots.ts";
import type { BurnerSpot } from "../../../lib/plan/furniture/burner-spots.ts";
import { box, finishPart } from "../products/part-shapes.ts";
import { atCorners, onBothSides } from "../products/product-model.ts";
import type { Layer } from "../products/product-model.ts";
import { CAST_IRON, GLASS } from "./surfaces.ts";
import type { ApplianceToBuild } from "./surfaces.ts";

type Heights = { surface: number; top: number };

export const RISE: Record<RangeTop, number> = { gas: 0.032, smooth: 0.002, coil: 0.014 };

const BAR = 0.012;
const BETWEEN_GRATES = 0.004;
const BURNER = { radius: 0.05, height: 0.008 };
const CAP = { radius: 0.036, height: 0.016 };
const PAN = { radius: 0.098, height: 0.003 };
const COIL = { radii: [0.03, 0.055, 0.08], thickness: 0.005 };
const RING = { large: 0.1, small: 0.078, line: 0.003 };
const STEEL = { color: "#b9bbbd", finish: "metal" } as const;
const FACING_UP = -Math.PI / 2;

export function burnerLayers(range: ApplianceToBuild, kind: RangeTop, cooktop: number): Layer[] {
  const spots = burnerSpots(range);
  const heights = { surface: cooktop - RISE[kind], top: cooktop };
  if (kind === "gas") {
    return gasBurners(spots, heights);
  }
  return kind === "coil" ? coils(spots, heights) : [rings(spots, heights)];
}

function gasBurners(spots: BurnerSpot[], heights: Heights): Layer[] {
  const { surface } = heights;
  return [
    { ...STEEL, parts: spots.map((spot) => disc(spot, surface, BURNER)) },
    {
      ...CAST_IRON,
      parts: spots.flatMap((spot) => [disc(spot, surface, CAP), ...grateOver(spot, heights)]),
    },
  ];
}

function grateOver({ x, z, width, depth }: BurnerSpot, { surface, top }: Heights): BufferGeometry[] {
  const low = top - BAR;
  const out = (width - BAR - BETWEEN_GRATES) / 2;
  const deep = (depth - BAR) / 2;
  const long = width - BETWEEN_GRATES;
  return [
    ...onBothSides((side) => [
      box([BAR, BAR, depth], [x + side * out, low, z]),
      box([long, BAR, BAR], [x, low, z + side * deep]),
    ]),
    box([BAR, BAR, depth], [x, low, z]),
    box([long, BAR, BAR], [x, low, z]),
    ...atCorners([out, deep], (across, along) => box([BAR, low - surface, BAR], [x + across, surface, z + along])),
  ];
}

function coils(spots: BurnerSpot[], { surface, top }: Heights): Layer[] {
  const { radii, thickness } = COIL;
  const loops = spots.flatMap(({ x, z }) =>
    radii.map((radius) =>
      finishPart(new TorusGeometry(radius, thickness, 4, 20), [x, top - thickness, z], { tilt: FACING_UP }),
    ),
  );
  return [
    { ...STEEL, parts: spots.map((spot) => disc(spot, surface, PAN)) },
    { ...CAST_IRON, parts: loops },
  ];
}

function rings(spots: BurnerSpot[], { top }: Heights): Layer {
  const parts = spots.map(({ x, z }, index) => {
    const radius = index % 3 === 0 ? RING.large : RING.small;
    return finishPart(new RingGeometry(radius - RING.line, radius, 40), [x, top, z], { tilt: FACING_UP });
  });
  return { color: "#77777b", finish: GLASS.finish, parts };
}

function disc(
  { x, z }: BurnerSpot,
  bottom: number,
  { radius, height }: { radius: number; height: number },
): BufferGeometry {
  return finishPart(new CylinderGeometry(radius, radius, height, 18), [x, bottom + height / 2, z]);
}
