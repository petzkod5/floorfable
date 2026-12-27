import { z } from "zod";

import { copyOpenings, openingsOf } from "../draw/copy-openings.ts";
import { drawRooms } from "../draw/draw-rooms.ts";
import { freeName } from "../draw/free-name.ts";
import { findFreeShift, shiftBy } from "../draw/free-place.ts";
import type { Home } from "../home/home.ts";
import { itemAt } from "../item-at.ts";
import { refuse } from "./action.ts";
import type { HomeOutcome } from "./action.ts";
import { placeInput, roomNameInput } from "./draw-inputs.ts";
import { findRoom } from "./find.ts";
import { floorInput, roomInput } from "./inputs.ts";
import { keepAll } from "./redraw-rooms.ts";
import { redrawLevel } from "./redraw.ts";

export const copyRoomInput = z.strictObject({
  floor: floorInput,
  room: roomInput,
  by: placeInput
    .optional()
    .describe("How far from the first room the second one goes, in metres. Leave it out for the nearest free place."),
  name: roomNameInput.optional(),
});

export function copyRoom(home: Home, { floor, room: id, by, name }: z.infer<typeof copyRoomInput>): HomeOutcome {
  return redrawLevel(home, floor, (level, sketch) => {
    const found = findRoom(level, id);
    if (found.refusal) {
      return found;
    }
    const room = itemAt(sketch.rooms, found.index);
    const outlines = sketch.rooms.map(({ corners }) => corners);
    const shift = by ?? findFreeShift(room.corners, [room.corners, ...outlines], outlines);
    const names = sketch.rooms.map((one) => one.name);
    const copy = { ...room, name: name ?? freeName(room.name, names), corners: shiftBy(room.corners, shift) };
    const drawn = drawRooms(sketch, [...keepAll(sketch), { from: null, room: copy }]);
    if (drawn.refusal !== null) {
      return refuse(drawn.refusal);
    }
    const openings = copyOpenings(drawn.sketch, openingsOf(room, sketch), shift);
    return {
      refusal: null,
      redrawing: { level, sketch: { ...drawn.sketch, openings } },
      words: `copied ${room.name}`,
    };
  });
}
