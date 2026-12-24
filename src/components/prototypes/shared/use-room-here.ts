import { useSyncExternalStore } from "react";

import { isInside } from "../../../lib/plan/geometry.ts";
import type { Room } from "../../../lib/plan/model.ts";
import type { PoseStore, SeenPose } from "../../stage/pose-store.ts";

const COMPASS = ["N", "NW", "W", "SW", "S", "SE", "E", "NE"];

export function usePose({ subscribe, get }: PoseStore): SeenPose {
  return useSyncExternalStore(subscribe, get, get);
}

export function useRoomHere(rooms: Room[], poses: PoseStore): Room | null {
  const readName = (): string => rooms.find(({ corners }) => isInside(poses.get(), corners))?.name ?? "";
  const name = useSyncExternalStore(poses.subscribe, readName, readName);
  return rooms.find((room) => room.name === name) ?? null;
}

export function describeHeading(heading: number, facing: number): string {
  const turns = heading / (Math.PI * 2) - facing / 360;
  const share = turns - Math.floor(turns);
  return COMPASS[Math.round(share * COMPASS.length) % COMPASS.length] ?? "N";
}
