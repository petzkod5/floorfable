import { itemAt } from "../../lib/item-at.ts";
import { findRoof } from "../../lib/plan/roof.ts";
import type { RoofsOver } from "../stage/photo/take-photo.ts";
import type { Homes } from "./use-homes.ts";

export function roofsOver({ home: { house, shown }, mode }: Homes): RoofsOver {
  const level = shown === null ? null : itemAt(house.levels, shown);
  if (mode === "model") {
    return { rooms: level ? findRoof(level.plan) : [], you: [] };
  }
  return { rooms: [], you: (level ?? house.ground).cover };
}
