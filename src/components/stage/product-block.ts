import type { BufferGeometry } from "three";

import type { ShownProduct } from "../../lib/plan/furniture/catalog.ts";
import { layTexture } from "./lay-texture.ts";
import { paint } from "./products/fit-to.ts";
import { box } from "./products/part-shapes.ts";
import { PRODUCT_BLOCK } from "./stage-colors.ts";

const SOFT = new Set(["ottoman", "mattress"]);

export function productBlock({ width, depth, height, look }: ShownProduct): BufferGeometry {
  const finish = look && SOFT.has(look.category) ? "cloth" : "painted";
  const parts = [box([width, height, depth], [0, 0, 0])];
  return layTexture(paint({ color: look?.color ?? PRODUCT_BLOCK, finish, parts }));
}
