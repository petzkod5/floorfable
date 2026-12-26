import type { BufferGeometry } from "three";

import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { colorOf, WOOD, shade } from "./general-colors.ts";
import { isRound } from "./naming.ts";
import { box, leg } from "./part-shapes.ts";
import type { Triple } from "./part-shapes.ts";
import { atCorners, onBothSides } from "./product-model.ts";
import type { Layer, ProductModel } from "./product-model.ts";
import { drum } from "./round-shapes.ts";

type Table = { width: number; depth: number; under: number; thickness: number; isRound: boolean };

const TALL_ENOUGH_FOR_APRON = 0.6;
const LONG = 1.5;

export function generalTable(product: ShownProduct): ProductModel {
  const { width, depth, height } = product;
  const thickness = Math.min(clamp(height * 0.06, [0.018, 0.04]), height / 3);
  const table = { width, depth, under: height - thickness, thickness, isRound: isRound(product) };
  const color = colorOf(product, WOOD);
  return {
    layers: () => [
      { color, finish: "wood", parts: [slab(table, [width, thickness, depth], table.under)] },
      { color: shade(color, 0.85), finish: "wood", parts: baseOf(product, table) },
      ...drawerOf(product, table, color),
    ],
  };
}

function baseOf({ title, look }: ShownProduct, table: Table): BufferGeometry[] {
  if (/\b(?:pedestal|tulip|martini|trumpet)\b/iu.test(title)) {
    return pedestals(table);
  }
  if (/\bwaterfall\b/iu.test(title)) {
    return panelEnds(table);
  }
  if (/\b(?:drum|block|plinth|cube|cylinder|monolith|solid base)\b/iu.test(title)) {
    return solidBase(table);
  }
  return [...legs(table), ...(look?.category === "desk" ? [] : apron(table))];
}

function legs({ width, depth, under, isRound: hasRoundTop }: Table): BufferGeometry[] {
  const radius = clamp(Math.min(width, depth) * 0.04, [0.012, 0.035]);
  const inset = radius + 0.02;
  const reach = ([width, depth] as const).map((side) =>
    hasRoundTop ? side * 0.31 : Math.max(side / 2 - inset, side / 4),
  );
  const [x = 0, z = 0] = reach;
  return atCorners([x, z], (across, along) => leg([radius, radius * 0.7, under], [across, along]));
}

function apron({ width, depth, under, isRound: hasRoundTop }: Table): BufferGeometry[] {
  if (under < TALL_ENOUGH_FOR_APRON || hasRoundTop) {
    return [];
  }
  const inset = Math.min(0.06, Math.min(width, depth) / 5);
  const [across, along] = [width / 2 - inset, depth / 2 - inset];
  return onBothSides((side) => [
    box([across * 2, 0.07, 0.02], [0, under - 0.07, side * along]),
    box([0.02, 0.07, along * 2], [side * across, under - 0.07, 0]),
  ]);
}

function pedestals({ width, depth, under }: Table): BufferGeometry[] {
  const isLong = width > depth * LONG && width > LONG;
  const foot = Math.min(depth, isLong ? width / 2 : width) * 0.55;
  const footHeight = Math.min(0.03, under / 4);
  const post = clamp(foot * 0.2, [0.03, 0.14]);
  return (isLong ? [-width / 4, width / 4] : [0]).flatMap((x) => [
    drum([foot, footHeight, foot], [x, 0, 0]),
    drum([post, under - footHeight, post], [x, footHeight, 0]),
  ]);
}

function panelEnds({ width, depth, under, thickness }: Table): BufferGeometry[] {
  return onBothSides((side) => [box([thickness, under, depth], [(side * (width - thickness)) / 2, 0, 0])]);
}

function solidBase(table: Table): BufferGeometry[] {
  const { width, depth, under } = table;
  const gap = Math.min(0.02, under / 5);
  return [slab(table, [width * 0.7, gap, depth * 0.7], 0), slab(table, [width * 0.86, under - gap, depth * 0.86], gap)];
}

function drawerOf({ look }: ShownProduct, { width, depth, under }: Table, color: string): Layer[] {
  if (look?.category !== "desk") {
    return [];
  }
  const tall = Math.min(0.11, under / 4);
  const inset = Math.min(0.06, depth / 6);
  const [across, along] = [width - inset * 2, depth - inset * 2];
  const count = Math.max(1, Math.round(across / 0.6));
  const each = across / count;
  const fronts = Array.from({ length: count }, (_, index) =>
    box(
      [each - 0.008, tall - 0.012, 0.012],
      [(index - (count - 1) / 2) * each, under - tall + 0.006, along / 2 + 0.006],
    ),
  );
  return [
    { color: shade(color, 0.6), finish: "wood", parts: [box([across, tall, along], [0, under - tall, 0])] },
    { color, finish: "wood", parts: fronts },
  ];
}

function slab({ isRound: hasRoundTop }: Table, size: Triple, y: number): BufferGeometry {
  return hasRoundTop ? drum(size, [0, y, 0]) : box(size, [0, y, 0]);
}

function clamp(value: number, [least, most]: [number, number]): number {
  return Math.min(most, Math.max(least, value));
}
