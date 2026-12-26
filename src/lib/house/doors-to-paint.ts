import { boxOfBar } from "../plan/casings.ts";
import type { InRoom } from "../plan/paint/paintable-rooms.ts";
import { upright } from "../plan/paint/surface-edges.ts";
import { bearingOf } from "../plan/paint/surface-names.ts";
import { furnishHouse } from "./furnish-house.ts";
import type { House } from "./house.ts";
import type { Level } from "./level.ts";
import { standingDoors } from "./standing-doors.ts";

export function doorsToPaint(level: Level, stairs: House["stairs"]): InRoom[] {
  const [pieces = []] = furnishHouse({ levels: [level], stairs });
  return standingDoors({ level, stairs, pieces }).map(({ wall, target, side, room, outlines }) => ({
    name: target.name,
    target,
    bearing: bearingOf([{ wall, side }]),
    room,
    edges: outlines.flatMap((bar) => {
      const { at, along, width } = boxOfBar(wall, bar);
      const [x, z] = [(along.x * width) / 2, (along.z * width) / 2];
      return upright({ x: at.x - x, z: at.z - z }, { x: at.x + x, z: at.z + z }, bar);
    }),
  }));
}
