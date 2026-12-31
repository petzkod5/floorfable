import { z } from "zod";

import { joinOutlines } from "../draw/join-outlines.ts";
import type { DrawnRoom, Sketch } from "../draw/sketch.ts";
import { gapToLine } from "../draw/spans.ts";
import type { Home } from "../home/home.ts";
import { itemAt } from "../item-at.ts";
import { edgesOf, isInside, middleOf, polygonArea } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { refuse } from "./action.ts";
import type { HomeOutcome } from "./action.ts";
import { floorInput, roomInput } from "./inputs.ts";
import { keepAll, onRooms, redrawRooms } from "./redraw-rooms.ts";

const IN_OUTER_WALL = 0.3;

export const joinRoomsInput = z.strictObject({ floor: floorInput, rooms: z.tuple([roomInput, roomInput]) });

export function joinRooms(home: Home, { floor, rooms: ids }: z.infer<typeof joinRoomsInput>): HomeOutcome {
  return onRooms(home, { floor, ids }, ({ level, sketch }, indexes) => {
    const [large = 0, small = 0] = indexes.toSorted((first, second) => areaOf(sketch, second) - areaOf(sketch, first));
    const [kept, gone] = [itemAt(sketch.rooms, large), itemAt(sketch.rooms, small)];
    const { outline, fault } = joinOutlines(kept.corners, gone.corners);
    if (fault !== null) {
      return refuse(describeFault(fault, kept, gone));
    }
    const next = keepAll(sketch)
      .filter(({ from }) => from !== small)
      .map((one) => (one.from === large ? { ...one, alsoFrom: small, room: { ...kept, corners: outline } } : one));
    const openings = sketch.openings.filter((opening) => !isAmidst(middleOf(opening), outline));
    const lost = sketch.openings.length - openings.length;
    return redrawRooms({ level, sketch: { ...sketch, openings }, next, lost }, `joined ${kept.name} and ${gone.name}`);
  });
}

function areaOf({ rooms }: Sketch, index: number): number {
  return polygonArea(itemAt(rooms, index).corners);
}

function isAmidst(spot: Spot, outline: Spot[]): boolean {
  return isInside(spot, outline) && edgesOf(outline).every((edge) => gapToLine(edge, spot) > IN_OUTER_WALL);
}

function describeFault(fault: "apart" | "around", kept: DrawnRoom, gone: DrawnRoom): string {
  return fault === "apart"
    ? `${kept.name} and ${gone.name} aren't side by side, so they can't be joined.`
    : `${kept.name} and ${gone.name} would close around another space, so they can't be joined.`;
}
