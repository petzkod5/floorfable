import type { ReactNode } from "react";

import type { Level } from "../../../lib/house/level.ts";
import { isUnderRoof } from "../../../lib/plan/roof.ts";
import { formatArea } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import { usePose } from "./use-pose.ts";

export function RoomHere({ level, poses, units }: { level: Level; poses: PoseStore; units: Units }): ReactNode {
  const index = usePose(poses, ({ room }) => room);
  const isIndoors = usePose(poses, (pose) => isUnderRoof(pose, level.cover));
  const room = index === null ? undefined : level.placed.rooms[index];
  return (
    <div id="room-here" className="room-here" role="status">
      <h2>{room?.name ?? (isIndoors === true ? level.name : "Outside")}</h2>
      {room && <p>{formatArea(room.area, units)}</p>}
    </div>
  );
}
