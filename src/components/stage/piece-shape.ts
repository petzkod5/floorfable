import type { BufferGeometry } from "three";

import type { FurnitureType, ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { applianceShape } from "./appliances/appliance-shape.ts";
import { cabinetShape } from "./cabinets/cabinet-shape.ts";
import { productShape } from "./product-shape.ts";
import type { FurnitureModels } from "./product-shape.ts";
import { showerShape } from "./showers/shower-shape.ts";

export function shapeOf(piece: ShownPiece, models: FurnitureModels): BufferGeometry {
  if (piece.type === "cabinet") {
    return cabinetShape(piece);
  }
  if (piece.type === "appliance") {
    return applianceShape(piece);
  }
  if (piece.type === "fitted-shower") {
    return showerShape(piece);
  }
  return piece.type === "product" ? productShape(piece, models) : modelOf(piece.type, models);
}

function modelOf(type: FurnitureType, models: FurnitureModels): BufferGeometry {
  const model = models.get(type);
  if (!model) {
    throw new Error(`There is no model of a ${type}.`);
  }
  return model;
}
