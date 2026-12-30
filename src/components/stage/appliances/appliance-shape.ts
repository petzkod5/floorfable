import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { ApplianceType } from "../../../lib/plan/furniture/appliances.ts";
import type { ShownAppliance } from "../../../lib/plan/furniture/catalog.ts";
import { layTexture } from "../lay-texture.ts";
import { paint } from "../products/fit-to.ts";
import type { Layer } from "../products/product-model.ts";
import { fridgeLayers } from "./fridge-shape.ts";
import { chimneyHoodLayers, underCabinetHoodLayers } from "./hood-shape.ts";
import { microwaveLayers } from "./microwave-shape.ts";
import { rangeLayers } from "./range-shape.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

const HANGING = new Map<ApplianceType, (appliance: ApplianceToBuild) => ApplianceLayers>([
  ["hanging-microwave", microwaveLayers],
  ["compact-hanging-microwave", microwaveLayers],
  ["under-cabinet-hood", underCabinetHoodLayers],
  ["chimney-hood", chimneyHoodLayers],
]);

const made = new Map<string, BufferGeometry>();

export function applianceShape(shown: ShownAppliance): BufferGeometry {
  const { appliance, width, height, depth, finish, top, hinge } = shown;
  const key = JSON.stringify([appliance, width, height, depth, finish, top, hinge]);
  const shape = made.get(key) ?? build(shown);
  made.set(key, shape);
  return shape;
}

export function applianceLayers(appliance: ApplianceToBuild): ApplianceLayers {
  const hangingLayers = HANGING.get(appliance.appliance);
  if (hangingLayers) {
    return hangingLayers(appliance);
  }
  return appliance.top === undefined ? fridgeLayers(appliance) : rangeLayers(appliance);
}

export function mergeLayers(layers: Layer[]): BufferGeometry {
  return mergeGeometries(layers.map((layer) => layTexture(paint(layer), layer.grain)));
}

function build(appliance: ApplianceToBuild): BufferGeometry {
  const { body, grips } = applianceLayers(appliance);
  return mergeLayers([...body, ...grips]);
}
