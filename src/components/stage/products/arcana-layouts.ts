import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { nearest } from "./nearest.ts";
import { METERS_PER_INCH } from "./product-model.ts";

export type ArcanaEnd = "arm" | "open" | "bumper";
export type ArcanaLayout = { start: ArcanaEnd; heading: number; runs: number[]; turns: number[]; finish: ArcanaEnd };
type Listed = { width: number; depth: number; layout: ArcanaLayout };

export const ARCANA_ROW = 37.5;

const DEEPEST_ROW = 60;
const ANGLED_ARM = 40;
const ANGLED_REACH = 47.5;
const BEND = 57;
const CORNER_REACH = 54.5;
const CORNER_FRONT = 24;

const LISTED: [Listed, ...Listed[]] = [
  { width: 85, depth: 71.5, layout: angled(ARCANA_ROW, "arm") },
  { width: 119.5, depth: 71.5, layout: angled(72, "bumper") },
  { width: 147.5, depth: 71.5, layout: angled(100, "open") },
  { width: 185, depth: 71.5, layout: angled(100 + ARCANA_ROW, "arm") },
  { width: 115.5, depth: 72.5, layout: angledTwice(115.5) },
  { width: 166.5, depth: 71.5, layout: angledTwice(166.5) },
  { width: 175, depth: 109.5, layout: corneredTwice(175, 109.5) },
  ...[164, 201.5].flatMap((long) => [
    { width: 126.5, depth: long, layout: cornered(126.5, long) },
    { width: long, depth: 126.5, layout: cornered(long, 126.5) },
  ]),
];

export function arcanaLayoutFor(product: ShownProduct): ArcanaLayout {
  const [width, depth] = [product.width / METERS_PER_INCH, product.depth / METERS_PER_INCH];
  if (depth < DEEPEST_ROW) {
    return { start: "arm", heading: 0, runs: [width], turns: [], finish: "arm" };
  }
  const farness = (listed: Listed): number => Math.hypot(listed.width - width, listed.depth - depth);
  return nearest(LISTED, farness).layout;
}

function angled(straight: number, finish: ArcanaEnd): ArcanaLayout {
  return { start: "arm", heading: -BEND, runs: [ANGLED_ARM, straight], turns: [BEND], finish };
}

function angledTwice(width: number): ArcanaLayout {
  const runs = [ANGLED_ARM, width - 2 * ANGLED_REACH, ANGLED_ARM];
  return { start: "arm", heading: -BEND, runs, turns: [BEND, BEND], finish: "arm" };
}

function cornered(width: number, depth: number): ArcanaLayout {
  const runs = [width - CORNER_REACH, CORNER_FRONT, depth - CORNER_REACH];
  return { start: "arm", heading: 0, runs, turns: [45, 45], finish: "bumper" };
}

function corneredTwice(width: number, depth: number): ArcanaLayout {
  const side = depth - CORNER_REACH;
  const runs = [side, CORNER_FRONT, width - 2 * CORNER_REACH, CORNER_FRONT, side];
  return { start: "arm", heading: -90, runs, turns: [45, 45, 45, 45], finish: "arm" };
}
