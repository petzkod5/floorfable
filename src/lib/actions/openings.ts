import { z } from "zod";

import { placeInWall } from "../draw/place-in-wall.ts";
import type { WantedOpening } from "../draw/place-in-wall.ts";
import type { DrawnOpening, Sketch } from "../draw/sketch.ts";
import { lengthOf } from "../draw/spans.ts";
import type { Home } from "../home/home.ts";
import type { Level } from "../house/level.ts";
import { distance, middleOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { OpeningKind } from "../plan/schema.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome, Refused } from "./action.ts";
import { placeInput } from "./draw-inputs.ts";
import { floorInput } from "./inputs.ts";
import { redrawLevel } from "./redraw.ts";
import type { Redrawn } from "./redraw.ts";

const MOST_AT_ONCE = 60;
const NARROWEST = 0.5;
const WIDEST = 20;
const NEAR = 0.6;
const USUAL_WIDTH: Record<OpeningKind, number> = { door: 0.9, window: 1.4, passage: 1.6 };

const kindInput = z
  .enum(["door", "window", "passage"])
  .describe("A passage is an opening without a door. A wide one makes two rooms one open space.");
const widthInput = z.number().min(NARROWEST).max(WIDEST);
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
          .describe("In metres. Usually 0.9 for a door, 1.4 for a window and 1.6 for a passage."),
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
    width: widthInput.optional().describe("How wide it should be, in metres."),
    kind: kindInput.optional(),
  })
  .refine(
    ({ to, width, kind }) => [to, width, kind].some((value) => value !== undefined),
    "Say what to change about it.",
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
      description: "Moves a door, window or passage, makes it wider or narrower, or makes it another kind.",
      input: changedInput,
    },
    changeOpening,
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

function changeOpening(home: Home, { floor, at, to, width, kind }: z.infer<typeof changedInput>): HomeOutcome {
  return redrawLevel(home, floor, (level, sketch) => {
    const found = findOpening(sketch, at);
    if (found.refusal) {
      return found;
    }
    const { opening } = found;
    const changed = {
      kind: kind ?? opening.kind,
      at: to ?? middleOf(opening),
      width: width ?? lengthOf(opening),
    };
    const rest = { ...sketch, openings: sketch.openings.filter((one) => one !== opening) };
    return putIn({ level, sketch: rest }, [changed], `changed a ${opening.kind}`);
  });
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
  wanted: WantedOpening[],
  words: string,
): Refused | Redrawn {
  const openings = [...sketch.openings];
  for (const one of wanted) {
    const placed = placeInWall({ ...sketch, openings }, one);
    if (placed.refusal !== null) {
      return refuse(placed.refusal);
    }
    openings.push(placed.opening);
  }
  return { refusal: null, redrawing: { level, sketch: { ...sketch, openings } }, words };
}

function findOpening(
  { openings }: Pick<Sketch, "openings">,
  at: Spot,
): Refused | { refusal: null; opening: DrawnOpening } {
  const [opening] = openings
    .filter((one) => distance(middleOf(one), at) < NEAR)
    .toSorted((first, second) => distance(middleOf(first), at) - distance(middleOf(second), at));
  return opening
    ? { refusal: null, opening }
    : refuse(`There's no door, window or passage at x ${at.x}, z ${at.z}. describe-home says where they are.`);
}

function describeOpenings(openings: { kind: OpeningKind }[]): string {
  const [first] = openings;
  if (!first || openings.some(({ kind }) => kind !== first.kind)) {
    return `${openings.length} doors and windows`;
  }
  return openings.length === 1 ? `a ${first.kind}` : `${openings.length} ${first.kind}s`;
}
