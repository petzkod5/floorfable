import { formatExactLength } from "../plan/units.ts";
import type { Units } from "../plan/units.ts";
import { roomsBeside } from "./between-rooms.ts";
import type { DrawnOpening, Sketch } from "./sketch.ts";
import { lengthOf } from "./spans.ts";
import { USUAL_THICKNESS } from "./walls-around.ts";

type Naming = { sketch: Pick<Sketch, "rooms">; units: Units; isFront?: boolean };

export function nameOpening(opening: DrawnOpening, { rooms }: Pick<Sketch, "rooms">): string {
  const [first, second] = roomsBeside(opening, USUAL_THICKNESS.outside, rooms).flatMap((room) => room?.name ?? []);
  if (first === undefined) {
    return `${opening.kind} outside`;
  }
  if (first === second) {
    return `${opening.kind} in ${first}`;
  }
  return second === undefined
    ? `${opening.kind} from ${first} to the outside`
    : `${opening.kind} between ${first} and ${second}`;
}

export function describeOpening(opening: DrawnOpening, { sketch, units, isFront = false }: Naming): string {
  const name = nameOpening(opening, sketch);
  const front = isFront ? ", the front door" : "";
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}${front}, ${formatExactLength(lengthOf(opening), units)} wide`;
}
