import { findFrontDoors } from "../plan/front-doors.ts";
import type { FrontDoor } from "../plan/front-doors.ts";
import type { Level } from "./level.ts";

export function frontDoorOf({ placed, base, cover }: Level): FrontDoor | null {
  return base === 0 ? (findFrontDoors(placed, cover)[0] ?? null) : null;
}

export function hasChosenFrontDoor(level: Level): boolean {
  return frontDoorOf(level)?.opening.isFront === true;
}
