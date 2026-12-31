import type { BufferGeometry } from "three";

import type { FurnitureType, ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { isTubEntrance } from "../../lib/plan/furniture/tubs.ts";
import { applianceShape } from "./appliances/appliance-shape.ts";
import { splashShape, withSplash } from "./backsplashes/backsplash-shape.ts";
import { cabinetShape } from "./cabinets/cabinet-shape.ts";
import { productShape } from "./product-shape.ts";
import type { FurnitureModels } from "./product-shape.ts";
import { showerShape } from "./showers/shower-shape.ts";

export function shapeOf(piece: ShownPiece, models: FurnitureModels): BufferGeometry {
  const shape = shapeWithoutSplash(piece, models);
  return piece.splash ? withSplash(shape, piece.splash) : shape;
}

function shapeWithoutSplash(piece: ShownPiece, models: FurnitureModels): BufferGeometry {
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

export function splashCornersIn({ splash }: ShownPiece): number {
  return splash ? splashShape(splash).getAttribute("position").count : 0;
}

export function hasTub(piece: ShownPiece): boolean {
  return piece.type === "fitted-shower" && isTubEntrance(piece.entrance);
}

function modelOf(type: FurnitureType, models: FurnitureModels): BufferGeometry {
  const model = models.get(type);
  if (!model) {
    throw new Error(`There is no model of a ${type}.`);
  }
  return model;
}
