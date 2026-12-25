import type { Piece, ShownPiece } from "../plan/furniture/catalog.ts";
import { furnish } from "../plan/furniture/furnish.ts";
import { piecesInHome } from "../plan/furniture/pieces-in-home.ts";
import type { Plan } from "../plan/model.ts";
import type { House } from "./house.ts";
import type { Level } from "./level.ts";
import { movePieces } from "./move-plan.ts";
import { clearOfStairs } from "./stairs.ts";

export type Unfurnished = Pick<House, "levels" | "stairs">;

const onShow = new WeakMap<Level, ShownPiece[]>();
const fromRules = new WeakMap<Plan, Piece[]>();

export function furnishHouse(house: Unfurnished): ShownPiece[][] {
  return house.levels.map((level) => {
    const pieces = onShow.get(level) ?? furnishLevel(house, level);
    onShow.set(level, pieces);
    return pieces;
  });
}

export function furnishByRules({ stairs }: Unfurnished, { placed, base }: Level): Piece[] {
  const pieces = fromRules.get(placed) ?? furnish(placed, clearOfStairs(stairs, base));
  fromRules.set(placed, pieces);
  return pieces;
}

function furnishLevel(house: Unfurnished, level: Level): ShownPiece[] {
  const { plan, shift, arrangement } = level;
  return arrangement ? movePieces(piecesInHome(plan, arrangement), shift) : furnishByRules(house, level);
}
