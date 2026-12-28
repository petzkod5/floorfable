import { z } from "zod";

import type { Sketch } from "../draw/sketch.ts";
import type { Home } from "../home/home.ts";
import { hasChosenFrontDoor } from "../house/front-door.ts";
import type { Spot } from "../plan/geometry.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome, Refused } from "./action.ts";
import { placeInput } from "./draw-inputs.ts";
import { floorInput } from "./inputs.ts";
import { findOpening } from "./openings.ts";
import { redrawLevel } from "./redraw.ts";

const NOT_OUTSIDE =
  "That door doesn't lead from a room to the outside, or it's a garage door or too narrow to walk in.";

const chosenInput = z.strictObject({
  floor: floorInput,
  at: placeInput
    .optional()
    .describe("Where the door is, as describe-home gives it. Leave it out to have the front door worked out again."),
});

export const FRONT_DOOR_ACTIONS = {
  "choose-front-door": defineHomeChange(
    {
      description:
        "Says which door is the front door, where a walk begins. Without a choice it's worked out from the plan. Only a door on the ground floor that leads outside can be one.",
      input: chosenInput,
    },
    chooseFrontDoor,
  ),
};

function chooseFrontDoor(home: Home, { floor, at }: z.infer<typeof chosenInput>): HomeOutcome {
  const { ground } = home.house;
  if (floor !== ground.storey) {
    return refuse(`The front door is on the ground floor. That is floor ${ground.storey}.`);
  }
  if (!at && !ground.plan.walls.some(({ openings }) => openings.some(({ isFront }) => isFront))) {
    return { refusal: null, home, change: { words: "left the front door as it was", storey: floor, ids: [] } };
  }
  const chosen = redrawLevel(home, floor, (level, sketch) => {
    const marked = markFront(sketch, at);
    const words = at ? "chose the front door" : "had the front door worked out";
    return marked.refusal ? marked : { refusal: null, redrawing: { level, sketch: marked.sketch }, words };
  });
  return at && !chosen.refusal && !hasChosenFrontDoor(chosen.home.house.ground) ? refuse(NOT_OUTSIDE) : chosen;
}

function markFront(sketch: Sketch, at: Spot | undefined): Refused | { refusal: null; sketch: Sketch } {
  const found = at ? findOpening(sketch, at) : null;
  if (found?.refusal) {
    return found;
  }
  if (found && found.opening.kind !== "door") {
    return refuse(`That is a ${found.opening.kind}. Only a door can be the front door.`);
  }
  const openings = sketch.openings.map((opening) => {
    const { isFront: _, ...plain } = opening;
    return opening === found?.opening ? { ...plain, isFront: true as const } : plain;
  });
  return { refusal: null, sketch: { ...sketch, openings } };
}
