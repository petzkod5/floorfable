import { z } from "zod";

import { roofPlanSchema } from "./house/roof-plan.ts";

export const storeySchema = z.int().min(-9).max(99);
const boxSchema = z.object({ left: z.number(), top: z.number(), right: z.number(), bottom: z.number() });
const floorSchema = z.object({ name: z.string(), storey: storeySchema, page: z.int(), box: boxSchema });

export const foundHomeSchema = z.object({ floors: z.array(floorSchema), roof: roofPlanSchema.nullable() });

export type Box = z.infer<typeof boxSchema>;
export type FoundHome = z.infer<typeof foundHomeSchema>;
export type Floor = z.infer<typeof floorSchema>;

export const MAX_PAGES = 20;
const MARGIN = 0.015;
const SMALL_COPY = 3;

export function hasFloors({ floors }: FoundHome): boolean {
  return floors.length > 0;
}

export function keepBestDrawings(floors: Floor[]): Floor[] {
  return floors.filter((floor, index) => {
    const versions = floors.filter((other) => other !== floor && other.storey === floor.storey);
    return !versions.some((other) => isBetterDrawing(other, floor, floors.indexOf(other) < index));
  });
}

export function numberStoreys(floors: Floor[]): Floor[] {
  if (floors.every(({ storey }) => storeySchema.safeParse(storey).success)) {
    return floors;
  }
  const storeys = [...new Set(floors.map(({ storey }) => storey))].toSorted((first, second) => first - second);
  const basements = storeys.filter((storey) => storey < 0).length;
  return floors.map((floor) => ({ ...floor, storey: storeys.indexOf(floor.storey) - basements }));
}

export function addMargins(floors: Floor[]): Floor[] {
  return floors.map((floor) => {
    const neighbours = floors.filter(({ page, box }) => page === floor.page && box !== floor.box).map(({ box }) => box);
    return { ...floor, box: widen(floor.box, neighbours) };
  });
}

function widen(box: Box, neighbours: Box[]): Box {
  const beside = neighbours.filter(({ top, bottom }) => top < box.bottom && bottom > box.top);
  const inColumn = neighbours.filter(({ left, right }) => left < box.right && right > box.left);
  const rightLimits = beside.filter(({ left }) => left >= box.right).map(({ left }) => (box.right + left) / 2);
  const leftLimits = beside.filter(({ right }) => right <= box.left).map(({ right }) => (box.left + right) / 2);
  const bottomLimits = inColumn.filter(({ top }) => top >= box.bottom).map(({ top }) => (box.bottom + top) / 2);
  const topLimits = inColumn.filter(({ bottom }) => bottom <= box.top).map(({ bottom }) => (box.top + bottom) / 2);
  return {
    left: Math.max(0, box.left - MARGIN, ...leftLimits),
    top: Math.max(0, box.top - MARGIN, ...topLimits),
    right: Math.min(1, box.right + MARGIN, ...rightLimits),
    bottom: Math.min(1, box.bottom + MARGIN, ...bottomLimits),
  };
}

function isBetterDrawing(other: Floor, floor: Floor, comesFirst: boolean): boolean {
  const isCopy = other.name.toLowerCase() === floor.name.toLowerCase();
  const timesLarger = areaOf(other.box) / areaOf(floor.box);
  const isSmallCopy = timesLarger > SMALL_COPY;
  return isSmallCopy || (isCopy && (timesLarger > 1 || (timesLarger === 1 && comesFirst)));
}

function areaOf({ left, top, right, bottom }: Box): number {
  return (right - left) * (bottom - top);
}
