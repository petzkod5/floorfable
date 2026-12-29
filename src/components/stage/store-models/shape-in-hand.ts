import { BufferAttribute } from "three";
import type { BufferGeometry } from "three";

import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { furnitureShape } from "../furniture-models.ts";
import type { FurnitureModels } from "../furniture-models.ts";
import { LIGHT_SPOT, withoutPatches } from "../indoor-light/patches.ts";
import { SHADE } from "./shades/model-shades.ts";
import type { StoreModel, StoreModels } from "./store-model.ts";

type Models = { models: FurnitureModels; own: StoreModels };

const UNTURNED = { at: { x: 0, z: 0 }, angle: 0 };
const PICTURE_SIDE = 128;
const CHANNELS = 4;
const FULL = 255;

const colored = new WeakMap<StoreModel, BufferGeometry>();

export function shapeInHand(piece: ShownPiece, { models, own }: Models): BufferGeometry {
  const model = piece.type === "product" ? own.get(piece.productId) : undefined;
  if (!model) {
    return withoutPatches(furnitureShape([{ ...piece, ...UNTURNED }], models));
  }
  const shape = colored.get(model) ?? withColors(model);
  colored.set(model, shape);
  const { width, height, depth } = piece;
  return shape.clone().scale(width / model.size.x, height / model.size.y, depth / model.size.z);
}

function withColors({ shape, picture }: StoreModel): BufferGeometry {
  const plain = shape.toNonIndexed().deleteAttribute(SHADE);
  const { count } = plain.getAttribute("position");
  return plain
    .setAttribute("color", new BufferAttribute(colorsOn(plain, picture), CHANNELS, true))
    .setAttribute("finish", new BufferAttribute(new Float32Array(count), 1))
    .setAttribute(LIGHT_SPOT, new BufferAttribute(new Float32Array(count * 2), 2));
}

function colorsOn(shape: BufferGeometry, picture: ImageBitmap): Uint8Array {
  const spots = shape.getAttribute("uv");
  const pixels = pixelsOf(picture);
  const colors = new Uint8Array(spots.count * CHANNELS).fill(FULL);
  for (let corner = 0; corner < spots.count; corner++) {
    const start = (pixelAt(spots.getY(corner)) * PICTURE_SIDE + pixelAt(spots.getX(corner))) * CHANNELS;
    const rgb = pixels.subarray(start, start + CHANNELS - 1);
    colors.set(
      Array.from(rgb, (value) => toLinear(value)),
      corner * CHANNELS,
    );
  }
  return colors;
}

function pixelsOf(picture: ImageBitmap): Uint8ClampedArray {
  const pen = new OffscreenCanvas(PICTURE_SIDE, PICTURE_SIDE).getContext("2d", { willReadFrequently: true });
  if (!pen) {
    return new Uint8ClampedArray(PICTURE_SIDE ** 2 * CHANNELS).fill(FULL);
  }
  pen.imageSmoothingQuality = "high";
  pen.drawImage(picture, 0, 0, PICTURE_SIDE, PICTURE_SIDE);
  return pen.getImageData(0, 0, PICTURE_SIDE, PICTURE_SIDE).data;
}

function pixelAt(share: number): number {
  return Math.min(PICTURE_SIDE - 1, Math.max(0, Math.floor(share * PICTURE_SIDE)));
}

function toLinear(value: number): number {
  const share = value / FULL;
  return Math.round(FULL * (share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4));
}
