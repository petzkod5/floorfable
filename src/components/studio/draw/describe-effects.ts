import { describeLost } from "../../../lib/draw/describe-lost.ts";
import { sketchOfLevel } from "../../../lib/draw/redraw-floors.ts";
import { EMPTY_SKETCH } from "../../../lib/draw/sketch.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
import { roomsWithoutDoor } from "../../../lib/draw/ways-in.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { formatStep } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { HomeEdit } from "../home-history.ts";
import type { Home } from "../home.ts";

const LEAST_SHIFT = 0.005;

export function describeEffects(edit: HomeEdit, before: Home, after: Home): string {
  if (edit.name !== "add-rooms" && edit.name !== "change-rooms" && edit.name !== "move-room") {
    return "";
  }
  const [was, is] = [before, after].map((home) => sketchOn(home, edit.input.floor));
  if (!was || !is) {
    return "";
  }
  const [known, now] = [namesWithoutDoor(was), namesWithoutDoor(is)];
  const shut = now.length > known.length ? now.filter((name) => !known.includes(name)) : [];
  const lost = describeLost(was.openings.length - is.openings.length);
  return shut.length === 0 ? lost : `${lost}. ${describeShut(shut)}`;
}

export function describeShut(names: string[]): string {
  return names.length === 1 ? `${names.join("")} has no door yet` : `These rooms have no door yet: ${names.join(", ")}`;
}

export function namesWithoutDoor(sketch: Sketch): string[] {
  return roomsWithoutDoor(sketch).map(({ name }) => name);
}

export function describeShift({ x, z }: Spot, units: Units): string {
  const parts = [
    { far: x, way: x > 0 ? "right" : "left" },
    { far: z, way: z > 0 ? "down" : "up" },
  ];
  return parts
    .filter(({ far }) => Math.abs(far) > LEAST_SHIFT)
    .map(({ far, way }) => `${formatStep(Math.abs(far), units)} ${way}`)
    .join(" and ");
}

function sketchOn({ house }: Home, floor: number): Sketch {
  const level = house.levels.find(({ storey }) => storey === floor);
  return level ? sketchOfLevel(level) : EMPTY_SKETCH;
}
