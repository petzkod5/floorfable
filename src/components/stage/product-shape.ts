import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { FinishName } from "../../lib/finishes.ts";
import { FURNITURE } from "../../lib/plan/furniture/catalog.ts";
import type { FurnitureType, ShownProduct } from "../../lib/plan/furniture/catalog.ts";
import { standInFor } from "../../lib/plan/furniture/stand-ins.ts";
import type { StandIn } from "../../lib/plan/furniture/stand-ins.ts";
import { layTexture } from "./lay-texture.ts";
import { productBlock } from "./product-block.ts";
import { detailedShape } from "./products/detailed-shape.ts";
import { recolor } from "./recolor.ts";

export type FurnitureModels = Map<FurnitureType, BufferGeometry>;

const RECOLORED: Partial<Record<FurnitureType, FinishName>> = {
  sofa: "cloth",
  armchair: "cloth",
  "coffee-table": "wood",
  "double-bed": "wood",
  "single-bed": "wood",
  sideboard: "wood",
  wardrobe: "wood",
  bookcase: "wood",
};

const made = new WeakMap<FurnitureModels, Map<string, BufferGeometry>>();

export function productShape(product: ShownProduct, models: FurnitureModels): BufferGeometry {
  const { productId, title, width, depth, height, look } = product;
  const shapes = made.get(models) ?? new Map<string, BufferGeometry>();
  made.set(models, shapes);
  const key = JSON.stringify([productId, title, width, depth, height, look?.category, look?.color]);
  const shape = shapes.get(key) ?? detailedShape(product) ?? borrowedShape(product, models);
  shapes.set(key, shape);
  return shape;
}

function borrowedShape(product: ShownProduct, models: FurnitureModels): BufferGeometry {
  const standIn = product.look ? standInFor(product.look.category, product) : null;
  const model = standIn ? models.get(standIn.type) : undefined;
  return standIn && model ? adapt(model, standIn, product.look?.color ?? null) : productBlock(product);
}

function adapt(model: BufferGeometry, { type, sideBySide, size }: StandIn, color: string | null): BufferGeometry {
  const { width, depth, height } = FURNITURE[type];
  const one = model.clone().scale(size.width / width, size.height / height, size.depth / depth);
  one.computeVertexNormals();
  layTexture(one);
  const finish = RECOLORED[type];
  if (color !== null && finish) {
    recolor(one, finish, color);
  }
  const first = (-(sideBySide - 1) * size.width) / 2;
  return mergeGeometries(
    Array.from({ length: sideBySide }, (_, index) => one.clone().translate(first + index * size.width, 0, 0)),
  );
}
