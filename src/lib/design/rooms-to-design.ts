import type { House } from "../house/house.ts";
import { isOpenBelow } from "../house/level.ts";
import type { Level } from "../house/level.ts";
import type { Room } from "../plan/model.ts";
import type { DesignScope } from "./design.ts";
import { chosenUse } from "./taste.ts";
import type { RoomUse, Taste } from "./taste.ts";

export type RoomToDesign = { level: Level; room: Room; index: number; use: RoomUse["use"] | null };

export function roomsToDesign(house: House, taste: Taste, scope: Pick<DesignScope, "room">): RoomToDesign[] {
  const { room: wanted } = scope;
  return house.levels
    .flatMap((level) =>
      level.placed.rooms.map((room, index) => {
        const use = chosenUse(taste, { storey: level.storey, room: index, name: room.name });
        return { level, room, index, use };
      }),
    )
    .filter(({ level, room, index, use }) =>
      wanted ? wanted.storey === level.storey && wanted.room === index : use !== "leave as it is" && !isOpenBelow(room),
    );
}
