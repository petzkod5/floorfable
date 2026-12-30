import type { ArrangedPiece } from "../lib/arrangement.ts";
import { floorToArrange } from "../lib/house/floor-to-arrange.ts";
import { buildHouse } from "../lib/house/house.ts";
import { changeType, FIRST_APPLIANCE } from "../lib/plan/furniture/appliances.ts";
import type { ApplianceType } from "../lib/plan/furniture/appliances.ts";
import type { FloorToArrange } from "../lib/plan/furniture/arrange.ts";
import { inches } from "../lib/plan/furniture/cabinets.ts";
import { newAppliancePiece } from "../lib/plan/furniture/new-piece.ts";
import type { Plan } from "../lib/plan/model.ts";

export function floorOf(plan: Plan, pieces: ArrangedPiece[] = []): FloorToArrange {
  const home = buildHouse([{ name: "Main floor", storey: 0, plan, arrangement: { version: 1, pieces } }]);
  return floorToArrange(home, home.ground);
}

export function applianceOf(type: ApplianceType, width: number): ArrangedPiece {
  const usual = changeType(FIRST_APPLIANCE, type);
  return newAppliancePiece({ ...usual, size: { ...usual.size, width: inches(width) } });
}
