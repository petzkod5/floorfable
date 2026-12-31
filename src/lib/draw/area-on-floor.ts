import { cutOut } from "../house/cut.ts";
import type { Level } from "../house/level.ts";
import { outlinesOf } from "../house/shell.ts";
import type { Spot } from "../plan/geometry.ts";
import { breadthOf, findAreaFault } from "./area-outline.ts";
import { roomsUnder } from "./rooms-under.ts";

const LEAST_SEEN = 0.02;

export function findFaultOnFloor({ placed: { rooms }, holes }: Level, corners: Spot[]): string | null {
  const fault = findAreaFault(corners);
  if (fault !== null) {
    return fault;
  }
  if (roomsUnder(corners, rooms).length === 0) {
    return "An area has to lie on the floor of a room. Terraces, and rooms that are open to below, have none to cover.";
  }
  const besideStairs = cutOut(corners, outlinesOf(holes));
  return besideStairs.every((piece) => breadthOf(piece) < LEAST_SEEN)
    ? "An area ends at the stairwell, so nothing of it would be seen there."
    : null;
}
