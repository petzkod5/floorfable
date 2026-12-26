import type { BufferGeometry } from "three";

import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { seatLayoutFor } from "../../../lib/plan/furniture/seat-layout.ts";
import type { SeatFront, SeatLayout } from "../../../lib/plan/furniture/seat-layout.ts";
import type { ProductModel } from "./product-model.ts";
import { footstool, seatRow } from "./seat-row.ts";
import type { Heights, SeatParts } from "./seat-row.ts";
import { PLAIN_SEAT, seatStyleOf } from "./seat-styles.ts";

type Side = -1 | 1;
type Place = { x?: number; z?: number; turn?: number };

const ALWAYS_SEATS = new Set(["sofa", "loveseat", "sectional", "futon", "outdoor-sofa"]);
const FOOTSTOOL_WIDTH = 0.8;
const APART = 0.04;

export function modularSeat(product: ShownProduct, store: string): ProductModel | null {
  const category = product.look?.category ?? "";
  const known = seatStyleOf(store, product.title);
  const isStool = category === "ottoman";
  if (!isStool && !ALWAYS_SEATS.has(category) && !(known && isUpholstered(category))) {
    return null;
  }
  const style = known ?? PLAIN_SEAT;
  const heights = {
    style,
    top: product.height,
    seat: isStool ? product.height : Math.min(0.46, product.height * 0.55),
  };
  return {
    recolored: "cloth",
    layers: () => {
      const { cloth, wood } = isStool ? footstool(product.width, product.depth, heights) : seatParts(product, heights);
      return [
        { color: style.color, finish: "cloth", parts: cloth },
        { color: style.wood, finish: "wood", parts: wood },
      ];
    },
  };
}

function isUpholstered(category: string): boolean {
  return ["armchair", "recliner", "chaise-lounge", "outdoor-chair"].includes(category);
}

function seatParts(product: ShownProduct, heights: Heights): SeatParts {
  const { width, depth } = product;
  const layout = seatLayoutFor(product.title, product);
  const { rowDepth, ends, fronts } = layout;
  const reach = depth - rowDepth;
  const row = seatRow(
    {
      width,
      seats: layout.seats,
      depth: rowDepth,
      ...ends,
      leftReach: fronts.left === "chaise" ? reach : 0,
      rightReach: fronts.right === "chaise" ? reach : 0,
    },
    heights,
  );
  const middle = layout.hasMiddle ? [put(footstool(width - 2 * rowDepth, reach, heights), { z: rowDepth / 2 })] : [];
  return gather([
    put(row, { z: (rowDepth - depth) / 2 }),
    ...frontParts(fronts.left, -1, { product, layout, heights }),
    ...frontParts(fronts.right, 1, { product, layout, heights }),
    ...middle,
  ]);
}

function frontParts(
  front: SeatFront,
  side: Side,
  { product, layout, heights }: { product: ShownProduct; layout: SeatLayout; heights: Heights },
): SeatParts[] {
  const { rowDepth, returnEnd } = layout;
  const reach = product.depth - rowDepth;
  const z = rowDepth / 2;
  if (front === "ottoman") {
    const width = Math.min(FOOTSTOOL_WIDTH, product.width);
    const x = side * (product.width / 2 - heights.style.armWidth - width / 2);
    return [put(footstool(width, reach - APART, heights), { x: width < product.width ? x : 0, z: z + APART / 2 })];
  }
  if (front !== "return") {
    return [];
  }
  const ends =
    side === 1 ? ({ left: "open", right: returnEnd } as const) : ({ left: returnEnd, right: "open" } as const);
  const row = seatRow({ width: reach, depth: rowDepth, ...ends, leftReach: 0, rightReach: 0 }, heights);
  return [put(row, { x: side * ((product.width - rowDepth) / 2), z, turn: -side * (Math.PI / 2) })];
}

function put({ cloth, wood }: SeatParts, { x = 0, z = 0, turn = 0 }: Place): SeatParts {
  const place = (shape: BufferGeometry): BufferGeometry => shape.rotateY(turn).translate(x, 0, z);
  return { cloth: cloth.map((shape) => place(shape)), wood: wood.map((shape) => place(shape)) };
}

function gather(parts: SeatParts[]): SeatParts {
  return { cloth: parts.flatMap(({ cloth }) => cloth), wood: parts.flatMap(({ wood }) => wood) };
}
