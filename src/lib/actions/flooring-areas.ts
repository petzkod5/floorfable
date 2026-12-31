import { z } from "zod";

import { shiftBy } from "../draw/free-place.ts";
import { tidyOutline } from "../draw/outlines.ts";
import { withContent } from "../home/home.ts";
import type { Home } from "../home/home.ts";
import { finishName, FLOOR_COLORS } from "../plan/flooring/floor-colors.ts";
import { areasIn, FLOOR_MATERIALS, isArea, LONGEST_AREA_ID, MOST_AREAS } from "../plan/flooring/flooring.ts";
import type { FloorArea } from "../plan/flooring/flooring.ts";
import type { Spot } from "../plan/geometry.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome } from "./action.ts";
import { changeTo, findArea, findFault } from "./areas-of-flooring.ts";
import { placeInput } from "./draw-inputs.ts";
import { findLevel } from "./find.ts";
import { colorInput, floorInput } from "./inputs.ts";

const cornersInput = z
  .array(placeInput)
  .describe(
    "The corners in order around the area, in metres from the middle of the ground floor: x runs right and z runs down the plan. A rectangle has four, an L has six. They may lie on walls, in the middle of a room or beyond the outer walls.",
  );
const areaInput = z.string().describe("The id of the area, as describe-home gives it.");
const materialInput = z.enum(FLOOR_MATERIALS);

const addedInput = z.strictObject({
  floor: floorInput,
  id: z.string().min(1).max(LONGEST_AREA_ID).optional().describe("An id for the area. Leave it out to get one."),
  corners: cornersInput,
  material: materialInput,
  color: colorInput,
});
const changedInput = z
  .strictObject({
    floor: floorInput,
    area: areaInput,
    corners: cornersInput.optional(),
    by: placeInput.optional().describe("How far to move it, in metres: x to the right and z down the plan."),
    material: materialInput.optional(),
    color: colorInput.optional(),
  })
  .refine(
    ({ corners, by, material, color }) => [corners, by, material, color].some((value) => value !== undefined),
    "Say what to change about the area.",
  )
  .refine(({ corners, by }) => corners === undefined || by === undefined, "Give new corners or how far to move it.");
const removedInput = z.strictObject({ floor: floorInput, areas: z.array(areaInput).min(1).max(MOST_AREAS) });

type Change = z.infer<typeof changedInput>;

export const FLOORING_AREA_ACTIONS = {
  "add-flooring-area": defineHomeChange(
    {
      description: `Lays a floor in an area with corners of its own, such as tiles inside the front door of an open living room. It lies on top of the floors of the rooms, may cross several rooms, and ends at the outer walls, stairwells and terraces. Where areas overlap, the later one is seen. For whole rooms use lay-floor. A home has at most ${MOST_AREAS} areas.`,
      input: addedInput,
    },
    addArea,
  ),
  "change-flooring-area": defineHomeChange(
    {
      description:
        "Gives an area of flooring new corners, moves it, or changes its material or color. Corners replace all the old ones, so give every corner, also to turn a rectangle into an L.",
      input: changedInput,
    },
    changeArea,
  ),
  "remove-flooring-areas": defineHomeChange(
    {
      description: "Takes areas of flooring away, so that the floors of the rooms below them are seen again.",
      input: removedInput,
      isDestructive: true,
    },
    removeAreas,
  ),
};

function addArea(home: Home, { floor, corners, ...rest }: z.infer<typeof addedInput>): HomeOutcome {
  const { id = crypto.randomUUID(), material, color } = rest;
  const found = findLevel(home, floor);
  if (found.refusal) {
    return found;
  }
  const areas = areasIn(home.flooring);
  if (areas.length >= MOST_AREAS) {
    return refuse(`A home has room for ${MOST_AREAS} areas of flooring. Remove one first.`);
  }
  if (areas.some((area) => area.id === id)) {
    return refuse(`There's already an area with the id ${id}.`);
  }
  const area = { id, storey: floor, corners: tidyOutline(corners), material, color };
  return (
    findFault(found.level, area.corners) ??
    changeTo(home, { level: found.level, area, words: `laid ${finishName(area)} in an area` })
  );
}

function changeArea(home: Home, change: Change): HomeOutcome {
  const found = findArea(home, change.floor, change.area);
  if (found.refusal) {
    return found;
  }
  const { level, area } = found;
  const corners = reshape(area, change);
  const fault = corners && findFault(level, corners);
  if (fault) {
    return fault;
  }
  const { material = area.material } = change;
  const usual = material === area.material ? area.color : (FLOOR_COLORS[material][0]?.color ?? area.color);
  const changed = { ...area, corners: corners ?? area.corners, material, color: change.color ?? usual };
  return changeTo(home, { level, area: changed, words: wordsFor(change, changed) });
}

function reshape({ corners: before }: FloorArea, { corners, by }: Change): Spot[] | null {
  if (corners) {
    return tidyOutline(corners);
  }
  return by ? shiftBy(before, by) : null;
}

function wordsFor({ corners, by, material, color }: Change, area: FloorArea): string {
  if (material !== undefined || color !== undefined) {
    return `laid ${finishName(area)} in an area`;
  }
  return corners && !by ? "reshaped an area of flooring" : "moved an area of flooring";
}

function removeAreas(home: Home, { floor, areas }: z.infer<typeof removedInput>): HomeOutcome {
  for (const id of areas) {
    const found = findArea(home, floor, id);
    if (found.refusal) {
      return found;
    }
  }
  const flooring = home.flooring.filter((laid) => !isArea(laid) || !areas.includes(laid.id));
  const words = areas.length === 1 ? "removed an area of flooring" : `removed ${areas.length} areas of flooring`;
  return {
    refusal: null,
    home: withContent(home, { ...home, flooring }),
    change: { words, storey: floor, ids: areas },
  };
}
