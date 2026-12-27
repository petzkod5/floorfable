import type { RoomPlace } from "../../../lib/design/design.ts";
import { isOpenBelow } from "../../../lib/house/level.ts";
import type { Home } from "../home.ts";

type RoomIn = RoomPlace & { key: string; name: string; label: string };

export function roomsIn({ floors }: Home): RoomIn[] {
  return floors.flatMap(({ storey, name: floor, plan }) =>
    plan.rooms
      .map((room, index) => ({ drawn: room, index }))
      .filter(({ drawn }) => !isOpenBelow(drawn))
      .map(({ drawn: { name }, index }) => ({
        storey,
        room: index,
        key: `${storey} ${index}`,
        name,
        label: floors.length > 1 ? `${name}, ${floor}` : name,
      })),
  );
}
