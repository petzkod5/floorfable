import { z } from "zod";

import { fromFixedEnd } from "../draw/move-wall-end.ts";
import { USUAL_WIDTH, placeInWall } from "../draw/place-in-wall.ts";
import type { WantedOpening } from "../draw/place-in-wall.ts";
import type { DrawnOpening, Sketch } from "../draw/sketch.ts";
import { lengthOf, spotAlong } from "../draw/spans.ts";
import type { Home } from "../home/home.ts";
import { hasChosenFrontDoor } from "../house/front-door.ts";
import type { Level } from "../house/level.ts";
import { distance, middleOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { MIN_OPENING } from "../plan/joins.ts";
import type { OpeningKind } from "../plan/schema.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome, Refused } from "./action.ts";
import { placeInput } from "./draw-inputs.ts";
import { floorInput } from "./inputs.ts";
import { redrawLevel } from "./redraw.ts";
import type { Redrawn } from "./redraw.ts";

const MOST_AT_ONCE = 60;
const NEAR = 0.6;

const kindInput = z
  .enum(["door", "window", "passage"])
  .describe("A passage is an opening without a door. A wide one makes two rooms one open space.");
const widthInput = z.number().min(0);
const inWallInput = placeInput.describe(
  "Where the middle of it is, on the line of a wall. It goes in the wall nearest to that.",
);
const knownInput = placeInput.describe("Where the door, window or passage is now, as describe-home gives it.");

const addedInput = z.strictObject({
  floor: floorInput,
  openings: z
    .array(
      z.strictObject({
        kind: kindInput,
        at: inWallInput,
        width: widthInput
          .optional()
          .describe(
            `In metres, at least ${MIN_OPENING}. Usually 0.9 for a door, 1.4 for a window and 1.6 for a passage.`,
          ),
      }),
    )
    .min(1)
    .max(MOST_AT_ONCE),
});
const changedInput = z
  .strictObject({
    floor: floorInput,
    at: knownInput,
    to: inWallInput.optional(),
    width: widthInput.optional().describe(`How wide it should be, in metres, at least ${MIN_OPENING}.`),
    end: placeInput
      .optional()
      .describe("With a width: the end that moves, as it is now. The other end stays. Without it, both ends move."),
    kind: kindInput.optional(),
  })
  .refine(
    ({ to, width, kind }) => [to, width, kind].some((value) => value !== undefined),
    "Say what to change about it.",
  )
  .refine(
    ({ to, width, end }) => end === undefined || (width !== undefined && to === undefined),
    "An end only goes with a width, and without a new place.",
  );
const removedInput = z.strictObject({ floor: floorInput, at: z.array(knownInput).min(1).max(MOST_AT_ONCE) });

export const OPENING_ACTIONS = {
  "add-openings": defineHomeChange(
    {
      description:
        "Puts doors, windows and passages in the walls of a floor. A door in an outer wall is a way in. It's refused if there's no wall there, or no free stretch that is long enough, and then none of them is added.",
      input: addedInput,
    },
    addOpenings,
  ),
  "change-opening": defineHomeChange(
    {
      description:
        "Moves a door, window or passage along its wall or into another one, makes it wider or narrower, or makes it another kind. If it was chosen as the front door and no longer leads outside, the front door is worked out again.",
      input: changedInput,
    },
    (home, change) => {
      const changed = changeOpening(home, change);
      const isLost =
        !changed.refusal && hasChosenFrontDoor(home.house.ground) && !hasChosenFrontDoor(changed.home.house.ground);
      return isLost ? changeOpening(home, change, false) : changed;
    },
  ),
  "remove-openings": defineHomeChange(
    {
      description: "Takes doors, windows and passages out of the walls of a floor and closes the walls.",
      input: removedInput,
      isDestructive: true,
    },
    removeOpenings,
  ),
};

function addOpenings(home: Home, { floor, openings }: z.infer<typeof addedInput>): HomeOutcome {
  const wanted = openings.map(({ kind, at, width = USUAL_WIDTH[kind] }) => ({ kind, at, width }));
  return redrawLevel(home, floor, (level, sketch) =>
    putIn({ level, sketch }, wanted, `added ${describeOpenings(wanted)}`),
  );
}

function changeOpening(home: Home, change: z.infer<typeof changedInput>, mayBeFront = true): HomeOutcome {
  const { floor, at, to, kind } = change;
  return redrawLevel(home, floor, (level, sketch) => {
    const found = findOpening(sketch, at);
    if (found.refusal) {
      return found;
    }
    const { opening } = found;
    const changed = { kind: kind ?? opening.kind, before: opening, ...placeAfter(opening, change) };
    const rest = { ...sketch, openings: sketch.openings.filter((one) => one !== opening) };
    const words = `${to ? "moved" : "changed"} a ${opening.kind}`;
    return putIn({ level, sketch: rest }, [{ ...changed, isFront: mayBeFront && opening.isFront === true }], words);
  });
}

function placeAfter(
  opening: DrawnOpening,
  { to, width = lengthOf(opening), end }: z.infer<typeof changedInput>,
): Pick<WantedOpening, "at" | "width" | "staysPut"> {
  if (!end) {
    return { at: to ?? middleOf(opening), width };
  }
  return { at: spotAlong(fromFixedEnd(opening, end), width / 2), width, staysPut: true };
}

function removeOpenings(home: Home, { floor, at }: z.infer<typeof removedInput>): HomeOutcome {
  return redrawLevel(home, floor, (level, sketch) => {
    let { openings } = sketch;
    const gone: DrawnOpening[] = [];
    for (const spot of at) {
      const found = findOpening({ openings }, spot);
      if (found.refusal) {
        return found;
      }
      gone.push(found.opening);
      openings = openings.filter((one) => one !== found.opening);
    }
    const words = `removed ${describeOpenings(gone)}`;
    return { refusal: null, redrawing: { level, sketch: { ...sketch, openings } }, words };
  });
}

function putIn(
  { level, sketch }: { level: Level; sketch: Sketch },
  wanted: (WantedOpening & { isFront?: boolean })[],
  words: string,
): Refused | Redrawn {
  const openings = [...sketch.openings];
  for (const { isFront = false, ...one } of wanted) {
    const placed = placeInWall({ ...sketch, openings }, one);
    if (placed.refusal !== null) {
      return refuse(placed.refusal);
    }
    openings.push({ ...placed.opening, ...(isFront && one.kind === "door" && { isFront }) });
  }
  return { refusal: null, redrawing: { level, sketch: { ...sketch, openings } }, words };
}

export function findOpening(
  { openings }: Pick<Sketch, "openings">,
  at: Spot,
): Refused | { refusal: null; opening: DrawnOpening } {
  const [opening] = openings
    .filter((one) => distance(middleOf(one), at) < NEAR)
    .toSorted((first, second) => distance(middleOf(first), at) - distance(middleOf(second), at));
  return opening
    ? { refusal: null, opening }
    : refuse(`There's no door, window or passage there. describe-home says what is nearest to x ${at.x}, z ${at.z}.`);
}

function describeOpenings(openings: { kind: OpeningKind }[]): string {
  const [first] = openings;
  if (!first || openings.some(({ kind }) => kind !== first.kind)) {
    return `${openings.length} doors and windows`;
  }
  return openings.length === 1 ? `a ${first.kind}` : `${openings.length} ${first.kind}s`;
}
