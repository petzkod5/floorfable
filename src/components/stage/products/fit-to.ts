import { Box3, BufferAttribute, Color, Vector3 } from "three";
import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { FINISH_NAMES } from "../../../lib/finishes.ts";
import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { MOST_STRETCH } from "../../../lib/plan/furniture/stand-ins.ts";
import { layTexture } from "../lay-texture.ts";
import type { Layer, ProductModel } from "./product-model.ts";

export function fitTo(
  { width, height, depth }: ShownProduct,
  { layers, statedHeight }: ProductModel,
): BufferGeometry | null {
  const shape = mergeGeometries(layers().map((layer) => paint(layer)));
  shape.computeBoundingBox();
  const around = shape.boundingBox ?? new Box3();
  const size = around.getSize(new Vector3());
  const middle = around.getCenter(new Vector3());
  const scales = [width / size.x, height / (statedHeight ?? size.y), depth / size.z] as const;
  if (Math.max(...scales) / Math.min(...scales) > MOST_STRETCH) {
    return null;
  }
  return layTexture(shape.translate(-middle.x, -around.min.y, -middle.z).scale(...scales));
}

export function paint({ color, finish, parts }: Layer): BufferGeometry {
  const shape = mergeGeometries(parts);
  const { count } = shape.getAttribute("position");
  const channels = [...new Color(color).toArray(), 1].map((channel) => Math.round(channel * 255));
  const colors = Uint8Array.from({ length: count * 4 }, (_, index) => channels[index % 4] ?? 0);
  return shape
    .setAttribute("color", new BufferAttribute(colors, 4, true))
    .setAttribute("finish", new BufferAttribute(new Float32Array(count).fill(FINISH_NAMES.indexOf(finish)), 1));
}
