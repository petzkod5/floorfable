import type { House } from "../../lib/house/house.ts";
import { placeInHouse, placeOnStorey } from "../../lib/house/place-on-storey.ts";
import { itemAt } from "../../lib/item-at.ts";
import type { LastView } from "../fables/last-views.ts";
import { createPoseStore } from "../stage/pose-store.ts";
import type { PoseStore } from "../stage/pose-store.ts";
import type { ViewMode } from "../stage/view-mode.ts";

export type ViewOnShow = { house: House; mode: ViewMode; floor: number | null; poses: PoseStore };
type FoundView = Omit<ViewOnShow, "house">;

export function describeView({ house, mode, floor, poses }: ViewOnShow): LastView | null {
  const pose = poses.placeIn(house);
  const place = pose && placeOnStorey(pose, house);
  const storey = floor === null ? null : itemAt(house.levels, floor).storey;
  return place || mode === "model" ? { mode, storey, place } : null;
}

export function findView({ mode, storey, place }: LastView, house: House): FoundView | null {
  const poses = createPoseStore();
  const pose = place && placeInHouse(place, house);
  if (pose) {
    poses.moveTo(house, pose);
  }
  if (mode !== "model") {
    return pose && { mode, floor: pose.floor, poses };
  }
  const floor = storey === null ? null : house.levels.findIndex((level) => level.storey === storey);
  return floor === -1 ? null : { mode, floor, poses };
}
