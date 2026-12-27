import { z } from "zod";

import { addWall, changeWall, removeWall } from "../draw/change-walls.ts";
import type { Drawn } from "../draw/draw-rooms.ts";
import { moveWallEnd } from "../draw/move-wall-end.ts";
import { moveWall } from "../draw/move-wall.ts";
import { resizeWall } from "../draw/resize-wall.ts";
import type { Sketch } from "../draw/sketch.ts";
import { nameWall } from "../draw/wall-names.ts";
import { stretchAt } from "../draw/wall-stretches.ts";
import type { Stretch } from "../draw/wall-stretches.ts";
import type { Home } from "../home/home.ts";
import type { Spot } from "../plan/geometry.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome, Refused } from "./action.ts";
import { placeInput } from "./draw-inputs.ts";
import { floorInput } from "./inputs.ts";
import { takeDrawn } from "./redraw-rooms.ts";
import { redrawLevel } from "./redraw.ts";

const THINNEST = 0.08;
const THICKEST = 0.5;
const SHORTEST = 0.3;
const LONGEST = 200;

const wallInput = placeInput.describe("The middle of the wall as it is now, as describe-home gives it in walls.");
const endInput = placeInput.describe("The end that moves, as it is now. The other end stays where it is.");
const outsideInput = z
  .boolean()
  .describe("Whether it's an outside wall. Once it's chosen, it stays that way when rooms change.");
const thicknessInput = z.number().min(THINNEST).max(THICKEST).describe("How thick the wall is, in metres.");

const movedInput = z.strictObject({
  floor: floorInput,
  at: wallInput,
  by: placeInput.describe("How far to move it, in metres: x to the right and z down the plan. Only sideways counts."),
});
const endMovedInput = z.strictObject({ floor: floorInput, at: wallInput, end: endInput, to: placeInput });
const resizedInput = z.strictObject({
  floor: floorInput,
  at: wallInput,
  end: endInput,
  length: z.number().min(SHORTEST).max(LONGEST).describe("The new length, in metres."),
});
const addedInput = z.strictObject({
  floor: floorInput,
  from: placeInput,
  to: placeInput,
  isOutside: outsideInput.optional(),
  thickness: thicknessInput.optional(),
});
const changedInput = z
  .strictObject({
    floor: floorInput,
    at: wallInput,
    isOutside: outsideInput.optional(),
    thickness: thicknessInput.optional(),
  })
  .refine(
    ({ isOutside, thickness }) => isOutside !== undefined || thickness !== undefined,
    "Say what to change about the wall.",
  );
const removedInput = z.strictObject({ floor: floorInput, at: wallInput });

export const WALL_ACTIONS = {
  "move-wall": defineHomeChange(
    {
      description:
        "Moves a wall sideways. The rooms beside it get larger or smaller, walls that meet it get longer or shorter, and its doors and windows go along. Nothing else moves.",
      input: movedInput,
    },
    (home, { floor, at, by }) =>
      onWall(home, { floor, at, done: "moved" }, (sketch, stretch) => moveWall(sketch, stretch, by)),
  ),
  "move-wall-end": defineHomeChange(
    {
      description:
        "Moves one end of a wall. Walls that end there and the corners of the rooms there go along, so this can make a wall slant.",
      input: endMovedInput,
    },
    (home, { floor, at, end, to }) =>
      onWall(home, { floor, at, done: "moved an end of" }, (sketch, stretch) =>
        moveWallEnd(sketch, stretch, { end, to }),
      ),
  ),
  "resize-wall": defineHomeChange(
    {
      description: "Gives a wall a length. The wall that it meets at the end that moves goes along sideways.",
      input: resizedInput,
    },
    (home, { floor, at, end, length }) =>
      onWall(home, { floor, at, done: "changed the length of" }, (sketch, stretch) =>
        resizeWall(sketch, stretch, { end, length }),
      ),
  ),
  "add-wall": defineHomeChange(
    {
      description:
        "Adds a wall from one place to another, such as half a wall in a room. It doesn't divide the room: use divide-room for that. It stays where it is when rooms change.",
      input: addedInput,
    },
    (home, { floor, from, to, ...traits }) =>
      redrawLevel(home, floor, (level, sketch) =>
        takeDrawn(addWall(sketch, { start: from, end: to }, traits), { level, words: "added a wall", isInPlace: true }),
      ),
  ),
  "change-wall": defineHomeChange(
    { description: "Makes a wall an outside or an inside one, or changes how thick it is.", input: changedInput },
    (home, { floor, at, ...traits }) =>
      onWall(home, { floor, at, done: "changed", isInPlace: true }, (sketch, stretch) =>
        changeWall(sketch, stretch, traits),
      ),
  ),
  "remove-wall": defineHomeChange(
    {
      description:
        "Takes out a wall with its doors, windows and paint. The rooms beside it stay two rooms, open to each other: use join-rooms to make them one.",
      input: removedInput,
      isDestructive: true,
    },
    (home, { floor, at }) => onWall(home, { floor, at, done: "removed", isInPlace: true }, removeWall),
  ),
};

type OnWall = { floor: number; at: Spot; done: string; isInPlace?: boolean };

function onWall(
  home: Home,
  { floor, at, done, isInPlace = false }: OnWall,
  draw: (sketch: Sketch, stretch: Stretch) => Drawn,
): HomeOutcome {
  return redrawLevel(home, floor, (level, sketch) => {
    const stretch = stretchAt(sketch, at);
    return stretch
      ? takeDrawn(draw(sketch, stretch), { level, words: `${done} ${nameWall(stretch, sketch)}`, isInPlace })
      : refuseMissing(at);
  });
}

function refuseMissing({ x, z: down }: Spot): Refused {
  return refuse(`There's no wall at x ${x}, z ${down}. describe-home says where the walls are.`);
}
