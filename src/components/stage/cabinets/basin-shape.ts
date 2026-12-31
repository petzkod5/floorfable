import { CircleGeometry } from "three";
import type { BufferGeometry } from "three";

import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import { COUNTERTOP } from "../../../lib/plan/furniture/countertops.ts";
import { basinSpots, TAP_BEHIND_BASIN } from "../../../lib/plan/furniture/vanities.ts";
import type { BasinShape } from "../../../lib/plan/furniture/vanities.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { finishPart } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { basinOutline } from "./basin-outline.ts";
import { hollowShape } from "./hollow-shape.ts";
import type { Cabinet } from "./surfaces.ts";
import { tapParts, tapSurface } from "./tap-shape.ts";

const PORCELAIN = "#f4f3ef";
const UNDER_COUNTERTOP = 0.005;
const DEEP = inches(5.5);
const DRAIN = { radius: 0.022, above: 0.002, sides: 16 };
const PROFILE = [
  { share: 1, down: 0 },
  { share: 0.96, down: 0.4 },
  { share: 0.86, down: 0.76 },
  { share: 0.62, down: 0.95 },
  { share: 0.05, down: 1 },
];

export function basinLayers({ size, vanity }: Cabinet): Layer[] {
  if (!vanity) {
    return [];
  }
  const spots = basinSpots(size, vanity);
  const top = size.height + COUNTERTOP.thickness;
  return [
    { color: PORCELAIN, finish: "ceramic", parts: spots.map((spot) => bowl(vanity.basin, spot, size.height)) },
    {
      ...tapSurface(vanity.tap),
      parts: spots.flatMap(({ x, z }) => [
        drain([x, size.height - DEEP + DRAIN.above, z]),
        ...tapParts([x, top, z - TAP_BEHIND_BASIN]),
      ]),
    },
  ];
}

function bowl(shape: BasinShape, { x, z }: Spot, rim: number): BufferGeometry {
  const outline = basinOutline(shape, UNDER_COUNTERTOP);
  const rings = PROFILE.map(({ share, down }) => ({
    outline: outline.map((spot) => ({ x: spot.x * share, z: spot.z * share })),
    height: rim - DEEP * down,
  }));
  return hollowShape(rings).translate(x, 0, z);
}

function drain(at: [number, number, number]): BufferGeometry {
  return finishPart(new CircleGeometry(DRAIN.radius, DRAIN.sides), at, { tilt: -Math.PI / 2 });
}
