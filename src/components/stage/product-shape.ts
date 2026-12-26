import type { BufferGeometry } from "three";

import { FURNITURE } from "../../lib/plan/furniture/catalog.ts";
import type { FurnitureType, ShownProduct } from "../../lib/plan/furniture/catalog.ts";
import { standInFor } from "../../lib/plan/furniture/stand-ins.ts";
import { layTexture } from "./lay-texture.ts";
import { productBlock } from "./product-block.ts";
import { detailedShape } from "./products/detailed-shape.ts";
import { generalShape } from "./products/general-shape.ts";
import { recolor } from "./recolor.ts";

export type FurnitureModels = Map<FurnitureType, BufferGeometry>;

const RECOLORED = new Set<FurnitureType>(["sofa", "armchair"]);

const made = new WeakMap<FurnitureModels, Map<string, BufferGeometry>>();

export function productShape(product: ShownProduct, models: FurnitureModels): BufferGeometry {
  const { productId, title, width, depth, height, look } = product;
  const shapes = made.get(models) ?? new Map<string, BufferGeometry>();
  made.set(models, shapes);
  const key = JSON.stringify([productId, title, width, depth, height, look?.category, look?.color]);
  const shape = shapes.get(key) ?? detailedShape(product) ?? generalShape(product) ?? borrowedShape(product, models);
  shapes.set(key, shape);
  return shape;
}

function borrowedShape(product: ShownProduct, models: FurnitureModels): BufferGeometry {
  const type = product.look ? standInFor(product.look.category, product) : null;
  const model = type ? models.get(type) : undefined;
  return type && model ? adapt(model, type, product) : productBlock(product);
}

function adapt(
  model: BufferGeometry,
  type: FurnitureType,
  { width, depth, height, look }: ShownProduct,
): BufferGeometry {
  const usual = FURNITURE[type];
  const shape = model.clone().scale(width / usual.width, height / usual.height, depth / usual.depth);
  shape.computeVertexNormals();
  layTexture(shape);
  if (look && look.color !== null && RECOLORED.has(type)) {
    recolor(shape, "cloth", look.color);
  }
  return shape;
}
