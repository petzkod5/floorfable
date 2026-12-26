import type { BufferGeometry } from "three";

import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { BEDDING, colorOf, LINEN, WOOD, shade, WALNUT } from "./general-colors.ts";
import { isUpholstered } from "./naming.ts";
import { box } from "./part-shapes.ts";
import { atCorners, onBothSides } from "./product-model.ts";
import type { Layer, ProductModel } from "./product-model.ts";

type Bed = { width: number; depth: number; height: number; frame: number; mattress: number; pillow: number };
type Style = "platform" | "upholstered" | "canopy";

const TALLEST_HEADBOARD = 1.7;
const POST = 0.06;
const BOARD = 0.04;
const PADDED_BOARD = 0.1;
const QUILT_SHARE = 0.62;

export function generalBed(product: ShownProduct): ProductModel {
  const { width, depth, height } = product;
  const frame = Math.min(0.28, height * 0.42);
  const mattress = Math.min(frame + 0.25, height * 0.82);
  const bed = { width, depth, height, frame, mattress, pillow: Math.min(mattress + 0.13, height) };
  const style = styleOf(product);
  return {
    layers: () => [
      ...(style === "upholstered" ? paddedFrame(product, bed) : [woodFrame(product, bed, style)]),
      ...bedding(bed, style === "platform" ? BOARD : PADDED_BOARD),
    ],
  };
}

function styleOf(product: ShownProduct): Style {
  const isNamedCanopy = /\b(?:canopy|poster)\b/iu.test(product.title) && product.height > 1.3;
  if (isNamedCanopy || product.height > TALLEST_HEADBOARD) {
    return "canopy";
  }
  return isUpholstered(product) ? "upholstered" : "platform";
}

function woodFrame(product: ShownProduct, bed: Bed, style: Style): Layer {
  const { width, depth, height, frame } = bed;
  const legHeight = frame * 0.45;
  const corner: [number, number] = [(width - POST) / 2, (depth - POST) / 2];
  const postHeight = style === "canopy" ? height : legHeight;
  const headboard = style === "canopy" ? Math.min(height * 0.6, 1.1) : height;
  const hasHeadboard = headboard > bed.pillow;
  return {
    color: colorOf(product, WOOD),
    finish: "wood",
    parts: [
      ...atCorners(corner, (x, z) => box([POST, postHeight, POST], [x, 0, z])),
      box([width - 0.01, frame - legHeight, depth - 0.01], [0, legHeight, 0]),
      ...(style === "canopy" ? canopyRails(bed) : []),
      ...(hasHeadboard ? [box([width - 0.004, headboard - frame, BOARD], [0, frame, (BOARD - depth) / 2])] : []),
      box([width, (frame - legHeight) * 0.9, BOARD], [0, legHeight, (depth - BOARD) / 2]),
    ],
  };
}

function canopyRails({ width, depth, height }: Bed): BufferGeometry[] {
  const y = height - POST;
  return onBothSides((side) => [
    box([width - POST * 2, POST, POST], [0, y, (side * (depth - POST)) / 2]),
    box([POST, POST, depth - POST * 2], [(side * (width - POST)) / 2, y, 0]),
  ]);
}

function paddedFrame(product: ShownProduct, { width, depth, height, frame, pillow }: Bed): Layer[] {
  const foot = Math.min(0.05, frame / 4);
  const hasHeadboard = height > pillow;
  const across = width - 0.02;
  return [
    {
      color: colorOf(product, LINEN),
      finish: "cloth",
      parts: [
        box([across, frame - foot, depth - 0.02], [0, foot, 0.01], { round: 0.04 }),
        ...(hasHeadboard
          ? [box([width, height - foot, PADDED_BOARD], [0, foot, (PADDED_BOARD - depth) / 2], { round: 0.045 })]
          : []),
      ],
    },
    {
      color: WALNUT,
      finish: "wood",
      parts: atCorners([width / 2 - 0.1, depth / 2 - 0.1], (x, z) => box([0.06, foot + 0.02, 0.06], [x, 0, z])),
    },
  ];
}

function bedding({ width, depth, frame, mattress, pillow }: Bed, board: number): Layer[] {
  const across = Math.max(width - 0.14, width * 0.8);
  const along = depth - board - 0.07;
  const middle = (board - 0.07) / 2;
  const count = width > 1.25 ? 2 : 1;
  const each = across / count;
  const puff = (pillow - mattress) * 0.12;
  const thick = pillow - mattress - puff;
  const quilt = along * QUILT_SHARE;
  const pillows = Array.from({ length: count }, (_, index) =>
    box(
      [Math.min(each - 0.06, 0.75), thick, Math.min(0.42, along * 0.22)],
      [(index - (count - 1) / 2) * each, mattress - 0.002, middle - along / 2 + along * 0.13],
      { round: thick * 0.45, puff },
    ),
  );
  return [
    {
      color: BEDDING,
      finish: "cloth",
      parts: [box([across, mattress - frame, along], [0, frame, middle], { round: 0.05 }), ...pillows],
    },
    {
      color: shade(BEDDING, 0.78),
      finish: "cloth",
      parts: [
        box(
          [across + 0.03, mattress - frame + 0.012, quilt],
          [0, frame + 0.003, middle + (along - quilt) / 2 + 0.012],
          {
            round: 0.05,
          },
        ),
      ],
    },
  ];
}
