import type { Level } from "../../../lib/house/level.ts";
import { alongLongestSide } from "../../../lib/plan/furniture/turn-by-room.ts";
import type { PoseStore } from "../pose-store.ts";

export function roomDirection({ placed }: Level, poses: PoseStore): number {
  return alongLongestSide(placed.rooms[poses.get()?.room ?? -1]?.corners ?? null);
}
