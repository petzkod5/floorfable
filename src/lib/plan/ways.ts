import { itemAt } from "../item-at.ts";
import type { Spot } from "./geometry.ts";

const WAYS = ["right", "down and right", "down", "down and left", "left", "up and left", "up", "up and right"];

export function wayOf({ x, z }: Spot): string {
  const eighths = Math.round((Math.atan2(z, x) / Math.PI) * 4);
  return itemAt(WAYS, eighths % WAYS.length);
}
