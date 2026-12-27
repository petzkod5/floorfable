import { formatExactLength } from "../plan/units.ts";
import type { Units } from "../plan/units.ts";
import { roomsBeside } from "./between-rooms.ts";
import type { Sketch } from "./sketch.ts";
import { lengthOf } from "./spans.ts";
import type { Stretch } from "./wall-stretches.ts";

export function nameWall({ wall, line }: Stretch, { rooms }: Pick<Sketch, "rooms">): string {
  const [first, second] = roomsBeside(line, wall.thickness, rooms).flatMap((room) => room?.name ?? []);
  if (first === undefined) {
    return "a wall outside";
  }
  if (first === second) {
    return `a wall in ${first}`;
  }
  return second === undefined ? `the outside wall of ${first}` : `the wall between ${first} and ${second}`;
}

export function describeWall(stretch: Stretch, sketch: Pick<Sketch, "rooms">, units: Units): string {
  const { wall, line } = stretch;
  const name = nameWall(stretch, sketch);
  const side = wall.exterior && !name.includes("outside") ? ", an outside wall" : "";
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}${side}, ${formatExactLength(lengthOf(line), units)} long`;
}
