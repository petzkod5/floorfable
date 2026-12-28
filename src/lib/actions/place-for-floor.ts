import { FLOOR_LIMIT, MAX_FLOORS } from "../fable.ts";
import type { House } from "../house/house.ts";
import { itemAt } from "../item-at.ts";

export function findMisplacement({ levels }: House, storey: number): string | null {
  const [below, above] = [itemAt(levels, 0).storey - 1, itemAt(levels, -1).storey + 1];
  if (storey < below || storey > above) {
    return `A new floor goes right above or below the others: ${above} or ${below}.`;
  }
  return levels.length >= MAX_FLOORS && !levels.some((level) => level.storey === storey) ? FLOOR_LIMIT : null;
}
