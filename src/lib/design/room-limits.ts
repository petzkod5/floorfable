import type { House } from "../house/house.ts";
import type { Level } from "../house/level.ts";
import { clearOfStairs } from "../house/stairs.ts";
import { wallBox } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { doorClearance } from "../plan/furniture/room-to-furnish.ts";
import { waysThrough } from "../plan/furniture/ways-through.ts";
import type { Room } from "../plan/model.ts";

export type RoomLimits = { doors: (room: Room) => Box[]; windows: Box[] };

const WINDOW_CLEARANCE = 0.4;

export function limitsOn({ stairs }: Pick<House, "stairs">, { placed, base }: Level): RoomLimits {
  const ways = waysThrough(placed);
  const stairways = clearOfStairs(stairs, base);
  return {
    doors: (room) => [...ways.map((way) => ({ ...way, depth: way.depth + doorClearance(room) * 2 })), ...stairways],
    windows: placed.walls.flatMap((wall) =>
      wall.openings.filter(({ kind }) => kind === "window").map((opening) => wallBox(wall, opening, WINDOW_CLEARANCE)),
    ),
  };
}
