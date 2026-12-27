import type { FurnitureType } from "./catalog.ts";

export const PICTURE_SIZE = { width: 320, height: 240 };

export function pictureOf(type: FurnitureType): string {
  return `/furniture/pictures/${type}.webp`;
}
