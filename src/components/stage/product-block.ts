import { BoxGeometry, BufferAttribute, Color } from "three";
import type { BufferGeometry } from "three";

import type { Size } from "../../lib/plan/furniture/catalog.ts";
import { PRODUCT_BLOCK } from "./stage-colors.ts";

export const CORNERS_OF_BLOCK = 36;

export function productBlock({ width, depth, height }: Size): BufferGeometry {
  const block = new BoxGeometry(width, height, depth).translate(0, height / 2, 0).toNonIndexed();
  block.deleteAttribute("uv");
  return block.setAttribute("color", paintCorners(block.getAttribute("position").count));
}

function paintCorners(count: number): BufferAttribute {
  const color = [...new Color(PRODUCT_BLOCK).toArray(), 1].map((channel) => Math.round(channel * 255));
  const channels = Array.from({ length: count }, () => color).flat();
  return new BufferAttribute(new Uint8Array(channels), color.length, true);
}
