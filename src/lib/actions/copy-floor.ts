import { z } from "zod";

import { drawFloorIn } from "../draw/change-floors.ts";
import { copyFloor } from "../draw/copy-floor.ts";
import type { Standing } from "../draw/copy-floor.ts";
import { sketchOfLevel } from "../draw/redraw-floors.ts";
import type { Home } from "../home/home.ts";
import type { House } from "../house/house.ts";
import { refuse } from "./action.ts";
import type { HomeOutcome } from "./action.ts";
import { floorNameInput } from "./draw-inputs.ts";
import { findLevel } from "./find.ts";
import { floorInput } from "./inputs.ts";
import { findMisplacement } from "./place-for-floor.ts";
import { whenUsable } from "./redraw.ts";

export const copiedFloorInput = z.strictObject({
  floor: floorInput,
  to: floorInput.describe("The number of the new floor. No floor may have it yet."),
  name: floorNameInput,
});

export function copyFloorTo(home: Home, { floor, to, name }: z.infer<typeof copiedFloorInput>): HomeOutcome {
  const found = findLevel(home, floor);
  if (found.refusal) {
    return found;
  }
  const taken = home.house.levels.find(({ storey }) => storey === to);
  const misplaced = taken ? `${taken.name} is there already. Remove it first.` : findMisplacement(home.house, to);
  if (misplaced !== null) {
    return refuse(misplaced);
  }
  const drawn = copyFloor(sketchOfLevel(found.level), standingOf(home.house, to));
  return drawn.refusal === null
    ? whenUsable(() => ({
        refusal: null,
        home: drawFloorIn(home, { name, storey: to, sketch: drawn.sketch }),
        change: { words: `copied ${found.level.name} to ${name}`, storey: to, ids: [] },
      }))
    : refuse(drawn.refusal);
}

function standingOf({ levels }: House, storey: number): Standing {
  if (storey < 0) {
    return "underground";
  }
  return levels.some((level) => level.storey >= 0 && level.storey < storey) ? "upstairs" : "on the ground";
}
