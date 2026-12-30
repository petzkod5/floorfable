import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { ShownAppliance } from "../../../lib/plan/furniture/catalog.ts";
import { heightWithout } from "../../../lib/plan/furniture/countertops.ts";
import { straightTop } from "../cabinets/countertop-shape.ts";
import { layTexture } from "../lay-texture.ts";
import { paint } from "../products/fit-to.ts";
import type { Layer } from "../products/product-model.ts";
import { dishwasherLayers } from "./dishwasher-shape.ts";
import { fridgeLayers } from "./fridge-shape.ts";
import { rangeLayers } from "./range-shape.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

const made = new Map<string, BufferGeometry>();

export function applianceShape(shown: ShownAppliance): BufferGeometry {
  const { appliance, width, height, depth, finish, top, hinge, countertop, coveredSides } = shown;
  const key = JSON.stringify([appliance, width, height, depth, finish, top, hinge, countertop, coveredSides]);
  const shape = made.get(key) ?? build(shown);
  made.set(key, shape);
  return shape;
}

export function applianceLayers(appliance: ApplianceToBuild): ApplianceLayers {
  if (appliance.appliance === "dishwasher") {
    return dishwasherLayers({ ...appliance, height: heightWithout(appliance.countertop, appliance.height) });
  }
  return appliance.top === undefined ? fridgeLayers(appliance) : rangeLayers(appliance);
}

export function mergeLayers(layers: Layer[]): BufferGeometry {
  return mergeGeometries(layers.map((layer) => layTexture(paint(layer), layer.grain)));
}

function build(appliance: ApplianceToBuild): BufferGeometry {
  const { body, grips } = applianceLayers(appliance);
  return mergeLayers([...body, ...grips, ...topLayers(appliance)]);
}

function topLayers({ width, height, depth, countertop, coveredSides = [] }: ApplianceToBuild): Layer[] {
  const size = { width, depth, height: heightWithout(countertop, height) };
  return countertop ? straightTop({ size, coveredSides }, countertop).filter(({ parts }) => parts.length > 0) : [];
}
