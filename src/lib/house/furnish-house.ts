import type { ShownPiece } from "../plan/furniture/catalog.ts";
import { furnish } from "../plan/furniture/furnish.ts";
import { piecesInHome } from "../plan/furniture/pieces-in-home.ts";
import type { House } from "./house.ts";
import type { Level } from "./level.ts";
import { movePieces } from "./move-plan.ts";
import { clearOfStairs } from "./stairs.ts";
import type { StairWay } from "./stairs.ts";

type BareLevel = Pick<Level, "plan" | "placed" | "shift" | "base" | "arrangement">;
export type BareHouse = { levels: BareLevel[]; stairs: StairWay[] };

export function bareHouse({ levels, stairs }: House): BareHouse {
  return {
    levels: levels.map(({ plan, placed, shift, base, arrangement = null }) => ({
      plan,
      placed,
      shift,
      base,
      arrangement,
    })),
    stairs: stairs.map(({ ramps, bottom, top }) => ({ ramps, bottom, top })),
  };
}

export function furnishHouse(house: BareHouse): ShownPiece[][] {
  return house.levels.map((level) => furnishLevel(house, level));
}

function furnishLevel({ stairs }: BareHouse, { plan, placed, shift, base, arrangement }: BareLevel): ShownPiece[] {
  return arrangement
    ? movePieces(piecesInHome(plan, arrangement), shift)
    : furnish(placed, clearOfStairs(stairs, base));
}
