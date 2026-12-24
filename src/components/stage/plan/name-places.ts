import { isBoxInside, isWithin, outlineOf, overlaps } from "../../../lib/plan/box.ts";
import type { Box, Outline } from "../../../lib/plan/box.ts";
import { boundsOf, centroidOf, distance } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { NamedRoom } from "./named-rooms.ts";
import { pixelAt } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";

type Fit = "full" | "name" | "narrow";
type Words = { width: number; depth: number };
type RoomShape = { outline: Outline; spots: Spot[] };
export type OnPlan = { rooms: NamedRoom[]; busy: Box[] };
type Choice = { fit: Fit; box: Omit<Box, "at">; spots: Spot[] };
type Shown = { choice: Choice; at: Spot };
type RoomName = { element: HTMLElement; choices: Choice[]; shown: Shown | null };
export type InTheWay = { at: Spot; reach: number };
export type NamePlaces = { keepClearOf: (things: InTheWay[]) => void };

const FITS: Fit[] = ["full", "name", "narrow"];
const GRID = 16;
const TO_WALL = 0.12;
const BEFORE_MOVING_BACK = 0.3;

export function placeNames(elements: HTMLElement[], { rooms, busy }: OnPlan, scale: PlanScale): NamePlaces {
  const sizes = FITS.map((fit) => ({ fit, words: measure(elements, fit, scale) }));
  fitAs(elements, "none");
  const names = rooms.flatMap(({ corners }, index): RoomName[] => {
    const element = elements[index];
    if (!element) {
      return [];
    }
    const outline = outlineOf(corners);
    const spots = spotsIn(corners);
    const loud = sizes.flatMap(({ fit, words }) => choiceFor(fit, words[index], { outline, spots }));
    const quiet = loud.flatMap((choice) => withoutBusySpots(choice, busy));
    const choices = quiet.length > 0 ? quiet : loud;
    return [{ element, choices, shown: null }];
  });
  return {
    keepClearOf: (things) => {
      for (const name of names) {
        moveName(name, things, scale);
      }
    },
  };
}

function measure(elements: HTMLElement[], fit: Fit, { pixelsPerMeter }: PlanScale): Words[] {
  fitAs(elements, fit);
  return elements.map(({ offsetWidth, offsetHeight }) => ({
    width: offsetWidth / pixelsPerMeter,
    depth: offsetHeight / pixelsPerMeter,
  }));
}

function fitAs(elements: HTMLElement[], fit: Fit | "none"): void {
  for (const { dataset } of elements) {
    dataset["fit"] = fit;
  }
}

function choiceFor(fit: Fit, words: Words | undefined, { outline, spots }: RoomShape): Choice[] {
  if (!words) {
    return [];
  }
  const { width, depth } = words;
  const box = { along: { x: 1, z: 0 }, width: width + TO_WALL * 2, depth: depth + TO_WALL * 2 };
  const fitting = spots.filter((at) => isBoxInside({ ...box, at }, outline));
  return fitting.length > 0 ? [{ fit, box, spots: fitting }] : [];
}

function withoutBusySpots(choice: Choice, busy: Box[]): Choice[] {
  const spots = choice.spots.filter((at) => !busy.some((other) => overlaps(other, { ...choice.box, at })));
  return spots.length > 0 ? [{ ...choice, spots }] : [];
}

function spotsIn(corners: Spot[]): Spot[] {
  const { left, right, top, bottom } = boundsOf(corners);
  const middle = centroidOf(corners);
  const steps = Array.from({ length: GRID - 1 }, (_, step) => (step + 1) / GRID);
  const grid = steps.flatMap((across) =>
    steps.map((down) => ({ x: left + (right - left) * across, z: top + (bottom - top) * down })),
  );
  return [middle, ...grid].toSorted((first, second) => distance(first, middle) - distance(second, middle));
}

function moveName(name: RoomName, things: InTheWay[], scale: PlanScale): void {
  const next = nextPlace(name, things);
  if (next?.at === name.shown?.at && next?.choice === name.shown?.choice) {
    return;
  }
  const { dataset, style } = name.element;
  dataset["slides"] = String(name.shown !== null);
  name.shown = next;
  if (!next) {
    fitAs([name.element], "none");
    return;
  }
  const { x, y } = pixelAt(scale, next.at);
  dataset["fit"] = next.choice.fit;
  style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
}

function nextPlace({ choices, shown }: RoomName, things: InTheWay[]): Shown | null {
  for (const choice of choices) {
    const at = nextSpot(choice, shown, things);
    if (at) {
      return { choice, at };
    }
  }
  return null;
}

function nextSpot({ box, spots, ...choice }: Choice, shown: Shown | null, things: InTheWay[]): Spot | null {
  const isFree = (at: Spot, gap: number): boolean =>
    things.every((thing) => !isWithin(thing.reach + gap, thing.at, { ...box, at }));
  const [middle] = spots;
  const now = shown?.at ?? middle;
  if (!middle || !now) {
    return null;
  }
  if (isFree(middle, now === middle ? 0 : BEFORE_MOVING_BACK)) {
    return middle;
  }
  if (shown?.choice.fit === choice.fit && isFree(now, 0)) {
    return now;
  }
  const others = spots.filter((at) => isFree(at, BEFORE_MOVING_BACK));
  return nearestTo(now, others);
}

function nearestTo(from: Spot, spots: Spot[]): Spot | null {
  let best: Spot | null = null;
  for (const spot of spots) {
    if (!best || distance(spot, from) < distance(best, from)) {
      best = spot;
    }
  }
  return best;
}
