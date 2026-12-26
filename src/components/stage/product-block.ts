import { BoxGeometry, BufferAttribute, Color } from "three";
import type { BufferGeometry } from "three";

import { FINISH_NAMES } from "../../lib/finishes.ts";
import type { FinishName } from "../../lib/finishes.ts";
import type { ShownProduct } from "../../lib/plan/furniture/catalog.ts";
import { layTexture } from "./lay-texture.ts";
import { PRODUCT_BLOCK } from "./stage-colors.ts";

const SOFT = new Set(["rug", "ottoman", "mattress"]);

export function productBlock({ width, depth, height, look }: ShownProduct): BufferGeometry {
  const block = new BoxGeometry(width, height, depth).translate(0, height / 2, 0).toNonIndexed();
  const { count } = block.getAttribute("position");
  const finish = look && SOFT.has(look.category) ? "cloth" : "painted";
  return layTexture(block)
    .setAttribute("color", paintCorners(count, look?.color ?? PRODUCT_BLOCK))
    .setAttribute("finish", finishCorners(count, finish));
}

function paintCorners(count: number, paint: string): BufferAttribute {
  const color = [...new Color(paint).toArray(), 1].map((channel) => Math.round(channel * 255));
  const channels = Array.from({ length: count }, () => color).flat();
  return new BufferAttribute(new Uint8Array(channels), color.length, true);
}

function finishCorners(count: number, finish: FinishName): BufferAttribute {
  return new BufferAttribute(new Float32Array(count).fill(FINISH_NAMES.indexOf(finish)), 1);
}
