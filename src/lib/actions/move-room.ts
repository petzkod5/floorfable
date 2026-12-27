import { z } from "zod";

import { matchEdges } from "../draw/follow-edges.ts";
import { shiftBy } from "../draw/free-place.ts";
import { moveInsideWith } from "../draw/walls-inside.ts";
import type { Home } from "../home/home.ts";
import { moveFurnitureWith } from "../home/move-furniture-with.ts";
import { itemAt } from "../item-at.ts";
import type { Spot } from "../plan/geometry.ts";
import type { HomeOutcome } from "./action.ts";
import { placeInput } from "./draw-inputs.ts";
import { floorInput, roomInput } from "./inputs.ts";
import { keepAll, onRooms, redrawRooms } from "./redraw-rooms.ts";

export const moveRoomInput = z.strictObject({
  floor: floorInput,
  room: roomInput,
  by: placeInput.describe("How far to move it, in metres: x to the right and z down the plan."),
});

export function moveRoom(home: Home, { floor, room: id, by }: z.infer<typeof moveRoomInput>): HomeOutcome {
  let corners: Spot[] = [];
  const moved = onRooms(home, { floor, ids: [id] }, ({ level, sketch }, [index = 0]) => {
    const room = itemAt(sketch.rooms, index);
    ({ corners } = room);
    const after = shiftBy(corners, by);
    const was = matchEdges(corners, corners) ?? [];
    const next = keepAll(sketch).map((one) =>
      one.from === index ? { ...one, was, room: { ...room, corners: after } } : one,
    );
    return redrawRooms({ level, sketch: moveInsideWith(sketch, corners, by), next }, `moved ${room.name}`);
  });
  return moved.refusal ? moved : { ...moved, home: moveFurnitureWith(moved.home, { storey: floor, corners, by }) };
}
