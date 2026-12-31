import type { z } from "zod";

import type { HomeCheck } from "../home/check-home.ts";
import type { HomeDescription } from "../home/describe-home.ts";
import type { Home, OpenHome } from "../home/home.ts";
import type { Units } from "../plan/units.ts";
import { refuse } from "./action.ts";
import type { ActionOutcome, HomeOutcome } from "./action.ts";
import { DESIGN_ACTIONS } from "./designs.ts";
import { DETAIL_ACTIONS } from "./details.ts";
import { DRAWING_ACTIONS } from "./drawing.ts";
import { FLOORING_AREA_ACTIONS } from "./flooring-areas.ts";
import { FLOORING_ACTIONS } from "./flooring.ts";
import { FURNITURE_ACTIONS } from "./furniture.ts";
import { LOOK_ACTIONS } from "./looks.ts";
import type { FreePlaces } from "./looks.ts";
import { PAINT_ACTIONS } from "./paint.ts";
import { READING_ACTIONS } from "./readings.ts";
import { ROOF_ACTIONS } from "./roof.ts";

const HOME_ACTIONS = {
  ...FURNITURE_ACTIONS,
  ...PAINT_ACTIONS,
  ...FLOORING_ACTIONS,
  ...FLOORING_AREA_ACTIONS,
  ...ROOF_ACTIONS,
  ...DRAWING_ACTIONS,
};
const UNDOABLE_ACTIONS = { ...HOME_ACTIONS, ...READING_ACTIONS, ...DESIGN_ACTIONS };

export const ACTIONS = { ...LOOK_ACTIONS, ...HOME_ACTIONS, ...DETAIL_ACTIONS };

export type ActionName = keyof typeof ACTIONS;
export type UndoableCall = {
  [Name in keyof typeof UNDOABLE_ACTIONS]: { name: Name; input: z.input<(typeof UNDOABLE_ACTIONS)[Name]["input"]> };
}[keyof typeof UNDOABLE_ACTIONS];
export type Outcome = ActionOutcome<HomeDescription | FreePlaces | HomeCheck>;

export function performAction(opened: OpenHome, name: string, input: unknown): Outcome {
  if (isActionName(name)) {
    return ACTIONS[name].perform(opened, input);
  }
  const known = Object.keys(ACTIONS).join(", ");
  return { kind: "refused", ...refuse(`There's no action called ${name}. There are ${known}.`) };
}

export function changeHome(home: Home, { name, input }: UndoableCall, units: Units = "ft"): HomeOutcome {
  return UNDOABLE_ACTIONS[name].changeHome(home, input, units);
}

function isActionName(name: string): name is ActionName {
  return Object.hasOwn(ACTIONS, name);
}
