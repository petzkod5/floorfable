import type { BufferGeometry } from "three";

import { FURNITURE } from "../../../lib/plan/furniture/catalog.ts";
import type { BuiltType } from "../../../lib/plan/furniture/catalog.ts";
import { box } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { applianceLayers, mergeLayers } from "./appliance-shape.ts";
import { surfacesOf } from "./surfaces.ts";

const FINISH = "stainless";
const UPSTAND = { height: 0.06, depth: 0.041 };

export function simpleApplianceShape(type: BuiltType): BufferGeometry {
  return mergeLayers(type === "fridge" ? simpleFridge() : simpleStove());
}

function simpleFridge(): Layer[] {
  const { body, grips } = applianceLayers({
    ...FURNITURE.fridge,
    appliance: "bottom-freezer-fridge",
    finish: FINISH,
    countertop: null,
  });
  return [...body, ...grips];
}

function simpleStove(): Layer[] {
  const { width, height, depth } = FURNITURE.stove;
  const countertop = height - UPSTAND.height;
  const { body, grips } = applianceLayers({
    appliance: "slide-in-range",
    finish: FINISH,
    top: "smooth",
    countertop: null,
    width,
    depth,
    height: countertop,
  });
  const upstand = box([width, UPSTAND.height, UPSTAND.depth], [0, countertop, (UPSTAND.depth - depth) / 2]);
  return [...body, ...grips, { ...surfacesOf(FINISH).front, grain: "x", parts: [upstand] }];
}
