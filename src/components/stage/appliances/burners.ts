import { LatheGeometry, RingGeometry, Vector2 } from "three";
import type { BufferGeometry } from "three";

import type { RangeTop } from "../../../lib/plan/furniture/appliances.ts";
import type { BurnerSpot } from "../../../lib/plan/furniture/burner-spots.ts";
import { box, finishPart } from "../products/part-shapes.ts";
import { atCorners, onBothSides } from "../products/product-model.ts";
import type { Layer } from "../products/product-model.ts";
import { coilShape } from "./coil-shape.ts";
import { CAST_IRON, GLASS } from "./surfaces.ts";

type Heights = { surface: number; top: number };
type Profile = readonly (readonly [number, number])[];

export const RISE: Record<RangeTop, number> = { gas: 0.032, smooth: 0.002, coil: 0.014 };

const BAR = 0.01;
const BETWEEN_GRATES = 0.004;
const FINGERS_END = 0.024;
const SIDES = 18;
const BURNER_SIZES = [0.8, 1.05, 1, 0.8];
const BURNER: Profile = [
  [0.054, 0],
  [0.05, 0.004],
  [0.042, 0.005],
  [0.04, 0.011],
];
const CAP: Profile = [
  [0.037, 0.011],
  [0.038, 0.015],
  [0.035, 0.018],
  [0, 0.018],
];
const DRIP_PAN: Profile = [
  [0.102, 0],
  [0.1, 0.005],
  [0.092, 0.005],
  [0.05, 0.001],
  [0, 0.001],
];
const RING = { large: [0.105, 0.07], small: [0.08], line: 0.002 };
const STEEL = { color: "#b9bbbd", finish: "metal" } as const;
const RING_COLOR = "#77777b";
const FACING_UP = -Math.PI / 2;

export function burnerLayers(spots: BurnerSpot[], kind: RangeTop, cooktop: number): Layer[] {
  const heights = { surface: cooktop - RISE[kind], top: cooktop };
  if (kind === "gas") {
    return gasBurners(spots, heights);
  }
  return kind === "coil" ? coils(spots, heights) : [rings(spots, heights)];
}

function gasBurners(spots: BurnerSpot[], heights: Heights): Layer[] {
  const { surface } = heights;
  return [
    { ...STEEL, parts: spots.map((spot, index) => turnedOn(spot, surface, BURNER, sizeOf(index))) },
    {
      ...CAST_IRON,
      parts: spots.flatMap((spot, index) => [turnedOn(spot, surface, CAP, sizeOf(index)), ...grateOver(spot, heights)]),
    },
  ];
}

function sizeOf(index: number): number {
  return BURNER_SIZES[index % BURNER_SIZES.length] ?? 1;
}

function grateOver({ x, z, width, depth }: BurnerSpot, { surface, top }: Heights): BufferGeometry[] {
  const low = top - BAR;
  const out = (width - BAR - BETWEEN_GRATES) / 2;
  const deep = (depth - BAR) / 2;
  const [across, along] = [out - FINGERS_END, deep - FINGERS_END];
  return [
    ...onBothSides((side) => [
      box([BAR, BAR, depth], [x + side * out, low, z]),
      box([width - BETWEEN_GRATES, BAR, BAR], [x, low, z + side * deep]),
      box([across, BAR, BAR * 0.8], [x + side * (FINGERS_END + across / 2), low, z]),
      box([BAR * 0.8, BAR, along], [x, low, z + side * (FINGERS_END + along / 2)]),
    ]),
    ...atCorners([out, deep], (right, front) => box([BAR, low - surface, BAR], [x + right, surface, z + front])),
  ];
}

function coils(spots: BurnerSpot[], { surface, top }: Heights): Layer[] {
  return [
    { ...STEEL, parts: spots.map((spot) => turnedOn(spot, surface, DRIP_PAN, 1)) },
    { ...CAST_IRON, parts: spots.map(({ x, z }) => finishPart(coilShape(), [x, top, z])) },
  ];
}

function rings(spots: BurnerSpot[], { top }: Heights): Layer {
  const parts = spots.flatMap(({ x, z }, index) =>
    (index % 3 === 0 ? RING.large : RING.small).map((radius) =>
      finishPart(new RingGeometry(radius - RING.line, radius, 40), [x, top, z], { tilt: FACING_UP }),
    ),
  );
  return { color: RING_COLOR, finish: GLASS.finish, parts };
}

function turnedOn({ x, z }: BurnerSpot, bottom: number, profile: Profile, scale: number): BufferGeometry {
  const outline = profile.map(([out, up]) => new Vector2(out * scale, up));
  return finishPart(new LatheGeometry(outline, SIDES), [x, bottom, z]);
}
