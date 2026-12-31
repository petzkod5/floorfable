import { z } from "zod";

import { divideOutline } from "../draw/divide-outline.ts";
import { freeName } from "../draw/free-name.ts";
import type { Home } from "../home/home.ts";
import { itemAt } from "../item-at.ts";
import { polygonArea } from "../plan/geometry.ts";
import { refuse } from "./action.ts";
import type { HomeOutcome } from "./action.ts";
import { placeInput, roomKindInput, roomNameInput } from "./draw-inputs.ts";
import { floorInput, roomInput } from "./inputs.ts";
import { keepAll, onRooms, redrawRooms } from "./redraw-rooms.ts";

export const divideRoomInput = z.strictObject({
  floor: floorInput,
  room: roomInput,
  from: placeInput.describe("Where the new wall starts. The line is lengthened to the walls of the room."),
  to: placeInput.describe("Where the new wall ends."),
  name: roomNameInput.optional().describe("The name of the new, smaller room."),
  kind: roomKindInput.optional().describe("The kind of the new, smaller room."),
});

export function divideRoom(
  home: Home,
  { floor, room: id, from, to, ...second }: z.infer<typeof divideRoomInput>,
): HomeOutcome {
  return onRooms(home, { floor, ids: [id] }, ({ level, sketch }, [index = 0]) => {
    const room = itemAt(sketch.rooms, index);
    const halves = divideOutline(room.corners, { start: from, end: to });
    if (!halves) {
      return refuse(`That line doesn't cross ${room.name}. Draw it from one wall of the room to another.`);
    }
    const isFirstLarger = polygonArea(halves.first) >= polygonArea(halves.second);
    const [large, small] = isFirstLarger ? [halves.first, halves.second] : [halves.second, halves.first];
    const names = sketch.rooms.map(({ name }) => name);
    const added = {
      kind: second.kind ?? room.kind,
      name: second.name ?? freeName(room.name, names),
      corners: small,
    };
    const next = [
      ...keepAll(sketch).map((one) => (one.from === index ? { from: index, room: { ...room, corners: large } } : one)),
      { from: index, room: added },
    ];
    return redrawRooms({ level, sketch, next }, `divided ${room.name}`);
  });
}
