import { doorsToPaint } from "../house/doors-to-paint.ts";
import type { Level } from "../house/level.ts";
import { paintName } from "../paint-colors.ts";
import { colorAt } from "../plan/paint/coats.ts";
import type { PaintSpot } from "../plan/paint/coats.ts";
import { paintableRooms } from "../plan/paint/paintable-rooms.ts";
import type { PaintableRoom } from "../plan/paint/paintable-rooms.ts";
import type { Home } from "./home.ts";
import { roomIdsOf } from "./room-ids.ts";
import { shorten } from "./tidy.ts";

export type SurfaceDescription = {
  id: string;
  name: string;
  room: string | null;
  color: string | null;
  colorName: string;
};

export function surfaceId({ x, z, part }: PaintSpot): string {
  return `${part}:${x.toFixed(2)}:${z.toFixed(2)}`;
}

export function roomsToPaint({ house }: Home, level: Level, north: number): PaintableRoom[] {
  return paintableRooms(level.plan, level.storey, north, doorsToPaint(level, house.stairs));
}

export function describePaint(home: Home, level: Level, north: number): SurfaceDescription[] {
  const ids = roomIdsOf(level.placed.rooms);
  return roomsToPaint(home, level, north).flatMap(({ index, surfaces }) =>
    surfaces.map(({ name, target }) => {
      const color = colorAt(home.paint, target.at);
      return {
        id: surfaceId(target.at),
        name: shorten(name),
        room: ids[index ?? -1] ?? null,
        color,
        colorName: paintName(color),
      };
    }),
  );
}
