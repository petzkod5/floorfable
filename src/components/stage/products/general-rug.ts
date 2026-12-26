import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { colorOf, LINEN, shade } from "./general-colors.ts";
import { isRound } from "./naming.ts";
import { box } from "./part-shapes.ts";
import { onBothSides } from "./product-model.ts";
import type { ProductModel } from "./product-model.ts";
import { drum, ring } from "./round-shapes.ts";

const BINDING = 0.015;
const BORDER_SHARE = 0.09;
const FIELD_HEIGHT = 0.85;

export function generalRug(product: ShownProduct): ProductModel {
  const { width, depth, height, title } = product;
  const color = colorOf(product, LINEN);
  const shortSide = Math.min(width, depth);
  const edge = /\bborder/iu.test(title) ? shortSide * BORDER_SHARE : Math.min(BINDING, shortSide * BORDER_SHARE);
  const inside = 1 - (2 * edge) / shortSide;
  const [innerWidth, innerDepth] = isRound(product)
    ? [width * inside, depth * inside]
    : [width - 2 * edge, depth - 2 * edge];
  const field = [innerWidth, height * FIELD_HEIGHT, innerDepth] satisfies [number, number, number];
  return {
    layers: () => [
      { color, finish: "cloth", parts: [isRound(product) ? drum(field, [0, 0, 0]) : box(field, [0, 0, 0])] },
      {
        color: shade(color, 0.6),
        finish: "cloth",
        parts: isRound(product)
          ? ring([width, height, depth], inside)
          : onBothSides((side) => [
              box([width, height, edge], [0, 0, (side * (depth - edge)) / 2]),
              box([edge, height, innerDepth], [(side * (width - edge)) / 2, 0, 0]),
            ]),
      },
    ],
  };
}
