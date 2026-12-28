import { paintName } from "../../paint-colors.ts";
import { asSentence } from "../furniture/describe-arranging.ts";
import { isInside } from "../geometry.ts";
import type { Plan } from "../model.ts";
import { distanceAlongWall } from "../walls.ts";
import { isSameSpot, onStorey } from "./coats.ts";
import type { PaintColor, PaintSpot, PaintTarget } from "./coats.ts";
import { framesIn } from "./frames.ts";
import { describeRoom, inLowerCase } from "./room-words.ts";
import { LOOK_DISTANCE, SIDES, spotOnFace } from "./stretches.ts";

type NewCoat = { target: PaintTarget; color: PaintColor; before: PaintColor };

export function describeCoat(target: PaintTarget, color: PaintColor, plan: Plan): string {
  const thing = describeThing(target, plan);
  return color === null ? `removed the paint from ${thing}` : `painted ${thing}`;
}

export function announceCoat({ target, color, before }: NewCoat, plan: Plan): string {
  const inColor = paintName(color).toLowerCase();
  if (color === before) {
    const thing = describeThing(target, plan);
    return color === null ? `There's no paint on ${thing}` : asSentence(`${thing} is already ${inColor}`);
  }
  const words = asSentence(describeCoat(target, color, plan));
  return color === null ? words : `${words} with ${inColor}`;
}

function describeThing({ at, name }: PaintTarget, plan: Plan): string {
  return `the ${inLowerCase(name)}${at.part === "frame" ? whereabouts(at, plan) : ""}`;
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
