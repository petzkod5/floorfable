import { itemAt } from "../../lib/item-at.ts";
import { findRoof } from "../../lib/plan/roof.ts";
import type { Slab } from "../../lib/plan/roof.ts";
import type { Homes } from "./use-homes.ts";

export function roofOver({ home, mode }: Homes): Slab[] {
  return mode === "walk" || home.shown === null ? [] : findRoof(itemAt(home.house.levels, home.shown).plan);
}
