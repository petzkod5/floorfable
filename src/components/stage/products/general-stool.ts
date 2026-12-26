import type { BufferGeometry } from "three";

import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { colorOf, LINEN, WOOD, shade, WALNUT } from "./general-colors.ts";
import { isRound, isUpholstered } from "./naming.ts";
import { box, leg } from "./part-shapes.ts";
import type { Triple } from "./part-shapes.ts";
import { atCorners, onBothSides } from "./product-model.ts";
import type { Layer, ProductModel } from "./product-model.ts";
import { drum } from "./round-shapes.ts";

type Seat = { width: number; depth: number; height: number; top: number; thickness: number; isRound: boolean };

const LOWEST_WITH_BACK = { stool: 0.8, bench: 0.65 };
const BAR_BACK_HEIGHT = 1.03;
const NEEDS_FOOTREST = 0.55;
const LEG = 0.035;
const BACK = 0.03;
const SLAT = 0.07;

export function generalStool(product: ShownProduct): ProductModel {
  const { width, depth, height, title } = product;
  const isPadded = isUpholstered(product);
  const top = hasBack(product) ? seatHeightUnderBack(product) : height;
  const thickness = Math.min(isPadded ? 0.09 : 0.035, top / 3);
  const seat = { width, depth, height, top, thickness, isRound: isRound(product) && top === height };
  const color = colorOf(product, isPadded ? LINEN : WOOD);
  const wood = isPadded ? WALNUT : shade(color, 0.85);
  const slats = /\bslat/iu.test(title);
  return {
    layers: () => [
      isPadded
        ? { color, finish: "cloth", parts: [pad(seat), ...(top < height ? [paddedBack(seat)] : [])] }
        : { color, finish: "wood", parts: [...(slats ? slatted(seat) : [board(seat)]), ...plainBack(seat)] },
      frameOf(seat, wood),
    ],
  };
}

function hasBack({ title, height, look }: ShownProduct): boolean {
  const lowest = look?.category === "bench" ? LOWEST_WITH_BACK.bench : LOWEST_WITH_BACK.stool;
  return !/\bbackless\b/iu.test(title) && height > lowest;
}

function seatHeightUnderBack({ height, look }: ShownProduct): number {
  if (look?.category === "bench") {
    return Math.min(0.46, height * 0.6);
  }
  return Math.min(height > BAR_BACK_HEIGHT ? 0.76 : 0.66, height * 0.76);
}

function pad(seat: Seat): BufferGeometry {
  const { width, depth, top, thickness } = seat;
  const puff = Math.min(0.012, thickness / 6);
  return seat.isRound
    ? drum([width, thickness, depth], [0, top - thickness, 0], thickness * 0.3)
    : box([width, thickness - puff * 2, depth], [0, top - thickness + puff, 0], { round: thickness * 0.4, puff });
}

function board({ width, depth, top, thickness, isRound: hasRoundSeat }: Seat): BufferGeometry {
  const size: Triple = [width, thickness, depth];
  return hasRoundSeat ? drum(size, [0, top - thickness, 0]) : box(size, [0, top - thickness, 0]);
}

function slatted({ width, depth, top, thickness }: Seat): BufferGeometry[] {
  const count = Math.max(2, Math.round(depth / SLAT));
  const each = (depth + 0.012) / count;
  return Array.from({ length: count }, (_, index) =>
    box([width, thickness, each - 0.012], [0, top - thickness, (index - (count - 1) / 2) * each]),
  );
}

function paddedBack({ width, depth, height, top }: Seat): BufferGeometry {
  const thick = Math.min(0.07, depth / 4);
  return box([width, height - top + 0.02, thick], [0, top - 0.02, (thick - depth) / 2], { round: thick * 0.4 });
}

function plainBack({ width, depth, height, top }: Seat): BufferGeometry[] {
  if (top === height) {
    return [];
  }
  const rail = (height - top) * 0.45;
  const z = (BACK - depth) / 2;
  return [
    box([width, rail, BACK], [0, height - rail, z]),
    ...onBothSides((side) => [box([BACK, height - top - rail, BACK], [(side * (width - BACK)) / 2, top, z])]),
  ];
}

function frameOf({ width, depth, top, thickness, isRound: hasRoundSeat }: Seat, color: string): Layer {
  const under = top - thickness;
  const half = Math.min(LEG, Math.min(width, depth) / 6) / 2;
  const [x, z] = hasRoundSeat ? [width * 0.3, depth * 0.3] : [width / 2 - half - 0.012, depth / 2 - half - 0.012];
  const rest = under * 0.32;
  return {
    color,
    finish: "wood",
    parts: [
      ...atCorners([x, z], (across, along) => leg([half, half * 0.8, under], [across, along])),
      ...(top > NEEDS_FOOTREST
        ? onBothSides((side) => [
            box([x * 2, 0.02, 0.02], [0, rest, side * z]),
            box([0.02, 0.02, z * 2], [side * x, rest, 0]),
          ])
        : onBothSides((side) => [box([x * 2, Math.min(0.045, under / 4), 0.018], [0, under * 0.88, side * z])])),
    ],
  };
}
