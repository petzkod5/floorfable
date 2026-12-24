import { isInside } from "../geometry.ts";
import type { Plan } from "../model.ts";
import { distanceAlongWall } from "../walls.ts";
import { isSameSpot, onStorey } from "./coats.ts";
import type { PaintColor, PaintSpot, PaintTarget } from "./coats.ts";
import { framesIn } from "./frames.ts";
import { spotOnFace } from "./stretches.ts";
import type { Side } from "./stretches.ts";

const LOOK_DISTANCE = 0.25;
const LONGEST_SHORT_FORM = 3;
const SIDES: Side[] = [1, -1];

export function describeCoat(target: PaintTarget, color: PaintColor, plan: Plan): string {
  const thing = `the ${inLowerCase(target.name)}${target.at.part === "frame" ? whereabouts(target.at, plan) : ""}`;
  return color === null ? `removed the paint from ${thing}` : `painted ${thing}`;
}

function whereabouts(frame: PaintSpot, plan: Plan): string {
  const rooms = roomsBeside(frame, plan).map((name) => describeRoom(name));
  return rooms.length > 1 ? ` between ${rooms.join(" and ")}` : rooms.map((room) => ` in ${room}`).join("");
}

function roomsBeside(frame: PaintSpot, { walls, rooms }: Plan): string[] {
  const storey = frame.storey ?? 0;
  const wall = walls.find((one) => framesIn(one).some((target) => isSameSpot(onStorey(target, storey).at, frame)));
  if (!wall) {
    return [];
  }
  const names = SIDES.flatMap((side) => {
    const spot = spotOnFace({ wall, side }, distanceAlongWall(frame, wall), LOOK_DISTANCE);
    return rooms.find(({ corners }) => isInside(spot, corners))?.name ?? [];
  });
  return [...new Set(names)];
}

function describeRoom(name: string): string {
  const isNumbered = /\d$/u.test(name);
  return isNumbered ? inLowerCase(name) : `the ${inLowerCase(name)}`;
}

function inLowerCase(name: string): string {
  return name
    .split(" ")
    .map((word) => (word.length > LONGEST_SHORT_FORM || /[a-z]/u.test(word) ? word.toLowerCase() : word))
    .join(" ");
}
