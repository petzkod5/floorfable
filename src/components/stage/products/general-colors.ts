import { Color } from "three";

import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";

export const WOOD = "#a3714a";
export const WALNUT = "#5f4230";
export const LINEN = "#b9afa2";
export const BLACK = "#1d1d1f";
export const BEDDING = "#f1efec";

export function colorOf({ look }: ShownProduct, usual: string): string {
  return look?.color ?? usual;
}

export function shade(color: string, brightness: number): string {
  return `#${new Color(color).multiplyScalar(brightness).getHexString()}`;
}
