import type { BufferGeometry } from "three";

import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { recolor } from "../recolor.ts";
import { designOf } from "./designs.ts";
import { fitTo } from "./fit-to.ts";
import { modularSeat } from "./modular-seat.ts";
import type { ProductModel } from "./product-model.ts";

export function detailedShape(product: ShownProduct): BufferGeometry | null {
  const [store = ""] = product.productId.split(":");
  for (const model of [designOf(product, store), modularSeat(product, store)]) {
    const shape = model ? fitTo(product, model) : null;
    if (model && shape) {
      return inColor(shape, model, product.look?.color ?? null);
    }
  }
  return null;
}

function inColor(shape: BufferGeometry, { recolored }: ProductModel, color: string | null): BufferGeometry {
  if (color !== null && recolored) {
    recolor(shape, recolored, color);
  }
  return shape;
}
