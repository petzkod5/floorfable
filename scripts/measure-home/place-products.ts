import { randomUUID } from "node:crypto";

import type { ArrangedPiece } from "../../src/lib/arrangement.ts";
import { itemAt } from "../../src/lib/item-at.ts";
import type { StoreProduct } from "../../src/lib/store-furniture.ts";

export type Floor = { width: number; depth: number };
type Cursor = { x: number; z: number; rowDepth: number };

const GAP = 0.25;
const AISLE = 0.6;
const FROM_WALL = 0.4;

export function placeProducts(products: readonly StoreProduct[], floor: Floor): ArrangedPiece[] {
  const start = { x: -floor.width / 2 + FROM_WALL, z: -floor.depth / 2 + FROM_WALL };
  const cursor: Cursor = { ...start, rowDepth: 0 };
  return products.map((product) => {
    const { id: optionId, size } = itemAt(product.options, 0);
    if (cursor.x + size.width > floor.width / 2 - FROM_WALL) {
      cursor.x = start.x;
      cursor.z += cursor.rowDepth + AISLE;
      cursor.rowDepth = 0;
    }
    const at = { x: cursor.x + size.width / 2, z: cursor.z + size.depth / 2 };
    cursor.x += size.width + GAP;
    cursor.rowDepth = Math.max(cursor.rowDepth, size.depth);
    if (cursor.z + cursor.rowDepth > floor.depth / 2 - FROM_WALL) {
      throw new Error(`There's no room for ${product.title}. Leave out a few large products.`);
    }
    return {
      id: randomUUID(),
      kind: "product",
      productId: product.id,
      optionId,
      title: product.title,
      size,
      look: { category: product.category, color: null },
      at,
      angle: 0,
      placedBy: "person",
    };
  });
}
