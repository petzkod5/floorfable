import { z } from "zod";

import { withContent } from "../home/home.ts";
import type { Home } from "../home/home.ts";
import { hasFloorToLay } from "../house/level.ts";
import type { Level } from "../house/level.ts";
import { itemAt } from "../item-at.ts";
import { describeLaying } from "../plan/flooring/floor-colors.ts";
import { FLOOR_MATERIALS, floorPlaceOf, layFloor } from "../plan/flooring/flooring.ts";
import type { Finish } from "../plan/flooring/flooring.ts";
import type { Room } from "../plan/model.ts";
import { describeRoom } from "../plan/paint/room-words.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome } from "./action.ts";
import { findLevel } from "./find.ts";
import { colorInput, floorInput, roomInput } from "./inputs.ts";
import { findAll } from "./redraw-rooms.ts";
import { listNames } from "./redraw.ts";

const MOST_ROOMS = 200;

const roomsInput = z.strictObject({
  floor: floorInput,
  rooms: z.array(roomInput).min(1).max(MOST_ROOMS),
});

type Laying = z.infer<typeof roomsInput> & { finish: Finish | null };

export const FLOORING_ACTIONS = {
  "lay-floor": defineHomeChange(
    {
      description:
        "Lays a floor of wood, tile, concrete or carpet in a color, in one or more rooms of a storey. It covers the whole room, and add-flooring-area lays one in a part of it. Outdoor rooms and rooms open to below keep what they have, and stairs stay oak. The usual floors are oak, tile in kitchens and bathrooms, and concrete in garages.",
      input: roomsInput.extend({ material: z.enum(FLOOR_MATERIALS), color: colorInput }),
    },
    (home, { floor, rooms, material, color }) => layIn(home, { floor, rooms, finish: { material, color } }),
  ),
  "remove-flooring": defineHomeChange(
    {
      description:
        "Takes the chosen floor out of one or more rooms, so that they have the usual floor for their kind again. The rooms stay: remove-floor is what takes out a whole storey.",
      input: roomsInput,
      isDestructive: true,
    },
    (home, input) => layIn(home, { ...input, finish: null }),
  ),
};

function layIn(home: Home, { floor, rooms: ids, finish }: Laying): HomeOutcome {
  const found = findLevel(home, floor);
  if (found.refusal) {
    return found;
  }
  const { level } = found;
  const chosen = findAll(level, ids);
  if (chosen.refusal) {
    return chosen;
  }
  const rooms = chosen.indexes.map((index) => itemAt(level.plan.rooms, index));
  const bare = rooms.find((room) => !hasFloorToLay(room));
  if (bare) {
    return refuse(`No floor can be chosen for ${describeRoom(bare.name)}, because it's outdoors or open to below.`);
  }
  let { flooring } = home;
  for (const room of rooms) {
    flooring = layFloor(flooring, floorPlaceOf(room, floor), finish);
  }
  return {
    refusal: null,
    home: flooring === home.flooring ? home : withContent(home, { ...home, flooring }),
    change: { words: describeLaying(finish, describeRooms(level, rooms)), storey: floor, ids },
  };
}

function describeRooms({ plan }: Level, rooms: Room[]): string {
  const choices = plan.rooms.filter((room) => hasFloorToLay(room));
  return rooms.length > 1 && rooms.length === choices.length
    ? "every room"
    : listNames(rooms.map(({ name }) => describeRoom(name)));
}
