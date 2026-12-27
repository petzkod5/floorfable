import { z } from "zod";

import { withContent } from "../home/home.ts";
import type { Home } from "../home/home.ts";
import { roomsToPaint, surfaceId } from "../home/paint-surfaces.ts";
import type { Level } from "../house/level.ts";
import { itemAt } from "../item-at.ts";
import { addCoat } from "../plan/paint/coats.ts";
import type { PaintColor, PaintTarget } from "../plan/paint/coats.ts";
import { describeCoat } from "../plan/paint/describe-coat.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome } from "./action.ts";
import { findLevel } from "./find.ts";
import { floorInput } from "./inputs.ts";

const MOST_SURFACES = 200;

const surfacesInput = z.strictObject({
  floor: floorInput,
  surfaces: z
    .array(z.string())
    .min(1)
    .max(MOST_SURFACES)
    .describe(
      "The ids of the walls, ceilings, frames and doors, as describe-home gives them for a room, such as wall:3.20:-1.45.",
    ),
});
const colorInput = z
  .string()
  .regex(/^#[\da-f]{6}$/iu, "Give the color as # and six hexadecimal digits, such as #9fb08c.")
  .toLowerCase()
  .describe("The color as # and six hexadecimal digits, such as #9fb08c.");

type Coating = { floor: number; surfaces: string[]; color: PaintColor };

export const PAINT_ACTIONS = {
  paint: defineHomeChange(
    {
      description:
        "Paints walls, ceilings, door and window frames, or the front and garage doors. A wall is painted on one side, up to the next corner.",
      input: surfacesInput.extend({ color: colorInput }),
    },
    putOn,
  ),
  "remove-paint": defineHomeChange(
    { description: "Takes the paint off walls, ceilings, frames or doors.", input: surfacesInput, isDestructive: true },
    (home, input) => putOn(home, { ...input, color: null }),
  ),
};

function putOn(home: Home, { floor, surfaces, color }: Coating): HomeOutcome {
  const found = findLevel(home, floor);
  if (found.refusal) {
    return found;
  }
  const { level } = found;
  const known = targetsOn(home, level);
  const missing = surfaces.find((id) => !known.has(id));
  if (missing !== undefined) {
    return refuse(`There's nothing to paint with the id ${missing} on ${level.name}.`);
  }
  const targets = surfaces.flatMap((id) => known.get(id) ?? []);
  let { paint } = home;
  for (const { at } of targets) {
    paint = addCoat(paint, { ...at, color });
  }
  return {
    refusal: null,
    home: paint === home.paint ? home : withContent(home, { ...home, paint }),
    change: { words: describeCoats(targets, color, level), storey: floor, ids: surfaces },
  };
}

function targetsOn(home: Home, level: Level): Map<string, PaintTarget> {
  const surfaces = roomsToPaint(home, level, 0).flatMap((room) => room.surfaces);
  return new Map(surfaces.map(({ target }) => [surfaceId(target.at), target]));
}

function describeCoats(targets: PaintTarget[], color: PaintColor, { plan }: Level): string {
  const first = describeCoat(itemAt(targets, 0), color, plan);
  const others = targets.length - 1;
  return others === 0 ? first : `${first} and ${others} more ${others === 1 ? "surface" : "surfaces"}`;
}
