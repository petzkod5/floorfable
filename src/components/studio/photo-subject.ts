import type { PhotoSubject } from "../stage/photo/photo-store.ts";
import { titleOf } from "./saving/work.ts";
import type { Homes } from "./use-homes.ts";

export function photoSubject({ home, mode, poses }: Homes, ownerId: string): PhotoSubject {
  const pose = mode === "model" ? null : poses.get();
  const rooms = pose ? home.house.levels[pose.floor]?.placed.rooms : undefined;
  const room = pose && pose.room !== null ? rooms?.[pose.room] : undefined;
  return { ownerId, home: titleOf(home), room: room?.name ?? null };
}
