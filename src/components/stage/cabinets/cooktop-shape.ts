import { cooktopBurners, cooktopOn } from "../../../lib/plan/furniture/burner-spots.ts";
import { COUNTERTOP } from "../../../lib/plan/furniture/countertops.ts";
import { burnerLayers, RISE } from "../appliances/burners.ts";
import { standingKnobs } from "../appliances/knobs.ts";
import { GLASS, surfacesOf } from "../appliances/surfaces.ts";
import { box } from "../products/part-shapes.ts";
import type { Triple } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import type { Cabinet } from "./surfaces.ts";

const PLATE = 0.006;
const EDGE = 0.0025;
const PANE = { inset: 0.008, above: 0.002 };
const KNOBS = { apart: 0.075, fromFront: 0.0425 };

export function cooktopLayers({ size, cooktop, finish = "stainless" }: Cabinet): Layer[] {
  if (!cooktop) {
    return [];
  }
  const { width, depth, z } = cooktopOn(size);
  const { front } = surfacesOf(finish);
  const bottom = size.height + COUNTERTOP.thickness;
  const burners = cooktopBurners(size);
  const plate: Layer = { ...front, grain: "x", parts: [box([width, PLATE, depth], [0, bottom, z], { round: EDGE })] };
  if (cooktop === "gas") {
    const knobs = knobsFor(burners.length, bottom + PLATE, z + depth / 2 - KNOBS.fromFront);
    return [plate, ...burnerLayers(burners, "gas", bottom + PLATE + RISE.gas), ...standingKnobs(knobs, finish)];
  }
  const { inset, above } = PANE;
  const pane = box([width - inset * 2, PLATE, depth - inset * 2], [0, bottom + above, z]);
  return [plate, { ...GLASS, parts: [pane] }, ...burnerLayers(burners, "smooth", bottom + above + PLATE + RISE.smooth)];
}

function knobsFor(count: number, y: number, z: number): Triple[] {
  return Array.from({ length: count }, (_, index) => [(index - (count - 1) / 2) * KNOBS.apart, y, z]);
}
