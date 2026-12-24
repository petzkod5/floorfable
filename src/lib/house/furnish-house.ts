import type { ShownPiece } from "../plan/furniture/catalog.ts";
import { furnish } from "../plan/furniture/furnish.ts";
import { piecesInHome } from "../plan/furniture/pieces-in-home.ts";
import type { House } from "./house.ts";
import type { Level } from "./level.ts";
import { movePieces } from "./move-plan.ts";
import { clearOfStairs } from "./stairs.ts";

type Unfurnished = Pick<House, "levels" | "stairs">;

export function furnishHouse(house: Unfurnished): ShownPiece[][] {
  return house.levels.map((level) => furnishLevel(house, level));
}

function furnishLevel({ stairs }: Unfurnished, { plan, placed, shift, base, arrangement }: Level): ShownPiece[] {
  return arrangement
    ? movePieces(piecesInHome(plan, arrangement), shift)
    : furnish(placed, clearOfStairs(stairs, base));
}
