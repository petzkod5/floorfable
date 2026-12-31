import { z } from "zod";

import { redrawFloors, sketchOfLevel } from "../draw/redraw-floors.ts";
import type { Sketch } from "../draw/sketch.ts";
import { findStairFault, gapToPath } from "../draw/stair-faults.ts";
import type { Home } from "../home/home.ts";
import type { Level } from "../house/level.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Stair } from "../plan/model.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome, Refused } from "./action.ts";
import { placeInput } from "./draw-inputs.ts";
import { findLevel } from "./find.ts";
import { floorInput } from "./inputs.ts";
import { whenUsable } from "./redraw.ts";

const NEAR = 1;
const NARROWEST = 0.7;
const WIDEST = 2.5;
const USUAL_WIDTH = 1;
const MOST_SPOTS = 5;

const lowerFloorInput = floorInput.describe(
  "The number of the floor where the stairs start, right below the one they lead to.",
);
const stairsInput = z.strictObject({
  floor: lowerFloorInput,
  path: z
    .array(placeInput)
    .min(2)
    .max(MOST_SPOTS)
    .describe(
      "The middle line of the stairs from the first step to the last, in metres from the middle of the ground floor. Two spots make straight stairs, three make one turn and four make a U. The whole line is best about 3.8 m long.",
    ),
  width: z
    .number()
    .min(NARROWEST)
    .max(WIDEST)
    .default(USUAL_WIDTH)
    .describe("How wide the stairs are, in metres. Keep the line at least half of that away from the walls."),
});
const removedInput = z.strictObject({
  floor: lowerFloorInput,
  at: placeInput.describe("Where the stairs start, as describe-home gives it."),
});

export const STAIR_ACTIONS = {
  "add-stairs": defineHomeChange(
    {
      description:
        "Joins a floor with the one above it by stairs, and leaves an opening for them in the upper floor. Both floors must be there first, with room for the stairs, and for a step before and after them. Have a hallway or landing above them.",
      input: stairsInput,
    },
    addStairs,
  ),
  "remove-stairs": defineHomeChange(
    {
      description: "Takes stairs out of the home and closes the opening above them.",
      input: removedInput,
      isDestructive: true,
    },
    removeStairs,
  ),
};

function addStairs(home: Home, { floor, path, width }: z.infer<typeof stairsInput>): HomeOutcome {
  const found = findFloors(home, floor);
  if (found.refusal) {
    return found;
  }
  const { below, above } = found;
  const [lower, upper] = [sketchOfLevel(below), sketchOfLevel(above)];
  const fault = findStairFault({ path, width }, { below: lower, above: upper });
  if (fault !== null) {
    return refuse(fault);
  }
  return whenUsable(() => {
    const joined = redrawFloors(home, [
      { level: below, sketch: withStair(lower, { way: "up", path, width }) },
      { level: above, sketch: withStair(upper, { way: "down", path: path.toReversed(), width }) },
    ]);
    return countStairs(joined, above) > countStairs(home, above)
      ? { refusal: null, home: joined, change: { words: "added stairs", storey: floor, ids: [] } }
      : refuse("Those stairs don't join the two floors, or there are stairs in that place already.");
  });
}

function removeStairs(home: Home, { floor, at }: z.infer<typeof removedInput>): HomeOutcome {
  const found = findFloors(home, floor);
  if (found.refusal) {
    return found;
  }
  const { below, above } = found;
  const [lower, upper] = [sketchOfLevel(below), sketchOfLevel(above)];
  const [withoutUp, withoutDown] = [withoutStairs(lower, "up", at), withoutStairs(upper, "down", at)];
  if (withoutUp === lower && withoutDown === upper) {
    return refuse(`There are no stairs up at x ${at.x}, z ${at.z}. describe-home says where they start.`);
  }
  return whenUsable(() => ({
    refusal: null,
    home: redrawFloors(home, [
      { level: below, sketch: withoutUp },
      { level: above, sketch: withoutDown },
    ]),
    change: { words: "removed stairs", storey: floor, ids: [] },
  }));
}

function findFloors(home: Home, storey: number): Refused | { refusal: null; below: Level; above: Level } {
  const found = findLevel(home, storey);
  if (found.refusal) {
    return found;
  }
  const { levels } = home.house;
  const above = levels[levels.indexOf(found.level) + 1];
  return above
    ? { refusal: null, below: found.level, above }
    : refuse(`There's no floor above ${found.level.name}. Draw it first.`);
}

function withStair(sketch: Sketch, stair: Stair): Sketch {
  return { ...sketch, stairs: [...sketch.stairs, stair] };
}

function withoutStairs(sketch: Sketch, way: Stair["way"], at: Spot): Sketch {
  const stairs = sketch.stairs.filter((stair) => stair.way !== way || gapToPath(at, stair.path) > NEAR);
  return stairs.length === sketch.stairs.length ? sketch : { ...sketch, stairs };
}

function countStairs({ house }: Home, { storey }: Level): number {
  const base = house.levels.find((level) => level.storey === storey)?.base;
  return house.stairs.filter(({ top, isOpen }) => isOpen && top === base).length;
}
