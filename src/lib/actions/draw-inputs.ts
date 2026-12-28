import { z } from "zod";

import { MOST_CORNERS } from "../draw/outlines.ts";
import { MAX_FLOOR_NAME } from "../fable.ts";
import { hasNull } from "../has-null.ts";
import { roomKindSchema } from "../plan/schema.ts";

const FARTHEST = 100;
const LONGEST_ROOM_NAME = 80;

const metersInput = z.number().min(-FARTHEST).max(FARTHEST);

export const placeInput = z.strictObject({ x: metersInput, z: metersInput });

export const cornersInput = z
  .array(placeInput)
  .min(3)
  .max(MOST_CORNERS)
  .describe(
    "The corners in order around the room, in metres from the middle of the ground floor: x runs right and z runs down the plan. A rectangle has four. Corners lie on the middle of the walls, so rooms side by side share the same line.",
  );

export const roomNameInput = nameInput(LONGEST_ROOM_NAME).describe(
  "The name of the room, such as Kitchen. A name with porch, covered or carport gives an outdoor room a roof, and a name with open to below leaves out the floor of the room.",
);

export const roomKindInput = roomKindSchema.describe(
  "The kind of room. outdoor is for porches and decks, which get no walls.",
);

export const floorNameInput = nameInput(MAX_FLOOR_NAME).describe("The name of the floor, such as Main floor.");

export const newRoomInput = z.strictObject({ name: roomNameInput, kind: roomKindInput, corners: cornersInput });

function nameInput(longest: number): z.ZodType<string, string> {
  return z
    .string()
    .trim()
    .min(1)
    .max(longest)
    .refine((name) => !hasNull(name), "That name has a character in it that can't be saved.");
}
