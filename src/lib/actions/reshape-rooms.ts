import { defineHomeChange } from "./action.ts";
import { copyRoom, copyRoomInput } from "./copy-room.ts";
import { divideRoom, divideRoomInput } from "./divide-room.ts";
import { joinRooms, joinRoomsInput } from "./join-rooms.ts";
import { moveRoom, moveRoomInput } from "./move-room.ts";

export const RESHAPING_ACTIONS = {
  "divide-room": defineHomeChange(
    {
      description:
        "Divides a room in two by a wall along a line. The larger part keeps the name and kind. The new wall has no door yet: add one with add-openings.",
      input: divideRoomInput,
    },
    divideRoom,
  ),
  "join-rooms": defineHomeChange(
    {
      description:
        "Joins two rooms that lie side by side into one, and takes out the wall between them. The larger one gives its name and kind.",
      input: joinRoomsInput,
      isDestructive: true,
    },
    joinRooms,
  ),
  "move-room": defineHomeChange(
    {
      description:
        "Moves a whole room with its doors, windows, furniture, paint and chosen floor. Walls that other rooms need stay. It's refused if it would overlap another room.",
      input: moveRoomInput,
    },
    moveRoom,
  ),
  "copy-room": defineHomeChange(
    {
      description:
        "Makes a second room of the same shape, with its doors and windows but without furniture, paint or its chosen floor.",
      input: copyRoomInput,
    },
    copyRoom,
  ),
};
