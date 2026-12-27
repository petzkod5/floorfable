import { findLimit } from "../draw/find-limit.ts";
import { redrawFloors, sketchOfLevel } from "../draw/redraw-floors.ts";
import type { Redrawing } from "../draw/redraw-floors.ts";
import type { Sketch } from "../draw/sketch.ts";
import { MAX_PLAN_LENGTH } from "../fable.ts";
import type { Home } from "../home/home.ts";
import type { Level } from "../house/level.ts";
import { UnusablePlanError } from "../plan/build.ts";
import { refuse } from "./action.ts";
import type { HomeOutcome, Refused } from "./action.ts";
import { findLevel } from "./find.ts";

export type Redrawn = { refusal: null; redrawing: Redrawing; words: string };

export function redrawLevel(
  home: Home,
  storey: number,
  draw: (level: Level, sketch: Sketch) => Refused | Redrawn,
): HomeOutcome {
  const found = findLevel(home, storey);
  if (found.refusal) {
    return found;
  }
  const drawn = draw(found.level, sketchOfLevel(found.level));
  if (drawn.refusal) {
    return drawn;
  }
  const limit = findLimit(drawn.redrawing.sketch);
  return limit === null
    ? whenUsable(() => ({
        refusal: null,
        home: redrawFloors(home, [drawn.redrawing]),
        change: { words: drawn.words, storey, ids: [] },
      }))
    : refuse(limit);
}

export function whenUsable(build: () => HomeOutcome): HomeOutcome {
  try {
    const built = build();
    return built.refusal || built.home.floors.every(({ raw }) => JSON.stringify(raw).length <= MAX_PLAN_LENGTH)
      ? built
      : refuse("That would make the plan too large to save. Take something out of this floor first.");
  } catch (error) {
    if (error instanceof UnusablePlanError) {
      return refuse(`No home can be built that way. ${error.message}`);
    }
    throw error;
  }
}

export function listNames(names: string[]): string {
  const [first = "nothing", ...others] = names;
  return others.length > 2 ? `${first} and ${others.length} more` : [first, ...others].join(" and ");
}
