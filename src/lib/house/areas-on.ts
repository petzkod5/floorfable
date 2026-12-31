import { areasIn } from "../plan/flooring/flooring.ts";
import type { FloorArea, LaidFloor } from "../plan/flooring/flooring.ts";
import type { Level } from "./level.ts";
import { moved } from "./move-plan.ts";

export function areasOn({ storey, shift }: Pick<Level, "storey" | "shift">, flooring: LaidFloor[]): FloorArea[] {
  return areasIn(flooring)
    .filter((area) => area.storey === storey)
    .map((area) => ({ ...area, corners: area.corners.map((corner) => moved(corner, shift)) }));
}
