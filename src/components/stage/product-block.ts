import { BoxGeometry, BufferAttribute, Color } from "three";
import type { BufferGeometry } from "three";

import { FINISH_NAMES } from "../../lib/finishes.ts";
import type { Size } from "../../lib/plan/furniture/catalog.ts";
import { layTexture } from "./lay-texture.ts";
import { PRODUCT_BLOCK } from "./stage-colors.ts";

export const CORNERS_OF_BLOCK = 36;

export function productBlock({ width, depth, height }: Size): BufferGeometry {
  const block = new BoxGeometry(width, height, depth).translate(0, height / 2, 0).toNonIndexed();
  const { count } = block.getAttribute("position");
  return layTexture(block).setAttribute("color", paintCorners(count)).setAttribute("finish", finishCorners(count));
}

function paintCorners(count: number): BufferAttribute {
  const color = [...new Color(PRODUCT_BLOCK).toArray(), 1].map((channel) => Math.round(channel * 255));
  const channels = Array.from({ length: count }, () => color).flat();
  return new BufferAttribute(new Uint8Array(channels), color.length, true);
}

function finishCorners(count: number): BufferAttribute {
  return new BufferAttribute(new Float32Array(count).fill(FINISH_NAMES.indexOf("painted")), 1);
}
