import { z } from "zod";

import { drawFloorIn, renameFloor, withoutFloor } from "../draw/change-floors.ts";
import { drawRooms } from "../draw/draw-rooms.ts";
import { tidyOutline } from "../draw/outlines.ts";
import { EMPTY_SKETCH } from "../draw/sketch.ts";
import { FLOOR_LIMIT, MAX_FLOORS } from "../fable.ts";
import type { Home } from "../home/home.ts";
import type { House } from "../house/house.ts";
import { itemAt } from "../item-at.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome } from "./action.ts";
import { floorNameInput, newRoomInput } from "./draw-inputs.ts";
import { findLevel } from "./find.ts";
import { floorInput } from "./inputs.ts";
import { whenUsable } from "./redraw.ts";

const MOST_ROOMS = 60;
const drawnFloorInput = z.strictObject({
  floor: floorInput.describe(
    "The number of the floor: 0 for the ground floor, 1 for the one above it, -1 for a basement. A new floor goes right above or below the others.",
  ),
  name: floorNameInput,
  rooms: z.array(newRoomInput).min(1).max(MOST_ROOMS),
});
const renamedInput = z.strictObject({ floor: floorInput, name: floorNameInput });
const removedInput = z.strictObject({ floor: floorInput });

export const FLOOR_ACTIONS = {
  "draw-floor": defineHomeChange(
    {
      description:
        "Draws a whole floor from the outlines of its rooms, with walls around them, and puts it in the home. A floor with the same number is replaced: its rooms, doors, windows, stairs, furniture and paint go. Use it for a new home or a new floor, and change-rooms for a floor that should mostly stay. Add doors and windows next, and then stairs.",
      input: drawnFloorInput,
      isDestructive: true,
    },
    drawFloor,
  ),
  "rename-floor": defineHomeChange(
    { description: "Gives a floor another name.", input: renamedInput },
    (home, { floor: storey, name }) => {
      const found = findLevel(home, storey);
      if (found.refusal) {
        return found;
      }
      const words = `renamed ${found.level.name} to ${name}`;
      return { refusal: null, home: renameFloor(home, storey, name), change: { words, storey, ids: [] } };
    },
  ),
  "remove-floor": defineHomeChange(
    {
      description:
        "Takes the highest or the lowest floor out of the home, with its furniture and paint and the stairs that lead to it.",
      input: removedInput,
      isDestructive: true,
    },
    removeFloor,
  ),
};

function drawFloor(home: Home, { floor: storey, name, rooms }: z.infer<typeof drawnFloorInput>): HomeOutcome {
  const misplaced = findMisplacement(home.house, storey);
  if (misplaced !== null) {
    return refuse(misplaced);
  }
  const next = rooms.map((room) => ({ from: null, room: { ...room, corners: tidyOutline(room.corners) } }));
  const drawn = drawRooms(EMPTY_SKETCH, next);
  return drawn.refusal === null
    ? whenUsable(() => ({
        refusal: null,
        home: drawFloorIn(home, { name, storey, sketch: drawn.sketch }),
        change: { words: `drew ${name}`, storey, ids: [] },
      }))
    : refuse(drawn.refusal);
}

function findMisplacement({ levels }: House, storey: number): string | null {
  const [below, above] = [itemAt(levels, 0).storey - 1, itemAt(levels, -1).storey + 1];
  if (storey < below || storey > above) {
    return `A new floor goes right above or below the others: ${above} or ${below}.`;
  }
  return levels.length >= MAX_FLOORS && !levels.some((level) => level.storey === storey) ? FLOOR_LIMIT : null;
}

function removeFloor(home: Home, { floor: storey }: z.infer<typeof removedInput>): HomeOutcome {
  const found = findLevel(home, storey);
  if (found.refusal) {
    return found;
  }
  const { levels } = home.house;
  if (levels.length === 1) {
    return refuse("A home needs at least one floor. Draw this one again instead.");
  }
  if (found.level !== levels.at(0) && found.level !== levels.at(-1)) {
    return refuse("Only the highest or the lowest floor can go.");
  }
  return whenUsable(() => ({
    refusal: null,
    home: withoutFloor(home, storey),
    change: { words: `removed ${found.level.name}`, storey: null, ids: [] },
  }));
}
