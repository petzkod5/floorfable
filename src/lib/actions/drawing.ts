import { FLOOR_ACTIONS } from "./floors.ts";
import { FRONT_DOOR_ACTIONS } from "./front-door.ts";
import { OPENING_ACTIONS } from "./openings.ts";
import { RESHAPING_ACTIONS } from "./reshape-rooms.ts";
import { ROOM_ACTIONS } from "./rooms.ts";
import { STAIR_ACTIONS } from "./stairs.ts";
import { WALL_ACTIONS } from "./walls.ts";

export const DRAWING_ACTIONS = {
  ...FLOOR_ACTIONS,
  ...ROOM_ACTIONS,
  ...RESHAPING_ACTIONS,
  ...OPENING_ACTIONS,
  ...FRONT_DOOR_ACTIONS,
  ...STAIR_ACTIONS,
  ...WALL_ACTIONS,
};
