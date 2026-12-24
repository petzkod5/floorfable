import type { Climb } from "../../../lib/house/climbs.ts";
import { cornersOf } from "../../../lib/plan/box.ts";
import { boundsOf, clamp } from "../../../lib/plan/geometry.ts";
import type { Bounds, Spot } from "../../../lib/plan/geometry.ts";
import type { Plan } from "../../../lib/plan/model.ts";

export type Size = { width: number; height: number };
export type Area = Size & Pixel;
export type PlanScale = Size & { left: number; top: number; pixelsPerMeter: number };
export type Pixel = { x: number; y: number };

const MARGIN = 0.4;
const GAP = 28;
const SMALLEST_SCALE = 1;

export function boundsAround({ walls, rooms }: Plan, climbs: Climb[]): Bounds {
  const { left, right, top, bottom } = boundsOf([
    ...walls.flatMap(({ start, end }) => [start, end]),
    ...rooms.flatMap(({ corners }) => corners),
    ...climbs.flatMap(({ treads }) => treads.flatMap(({ box }) => cornersOf(box))),
  ]);
  return { left: left - MARGIN, right: right + MARGIN, top: top - MARGIN, bottom: bottom + MARGIN };
}

export function fitBeside(board: Size, taken: Area, bounds: Bounds): PlanScale {
  const below = taken.y + taken.height + GAP;
  const toTheLeft = { x: 0, y: 0, width: taken.x - GAP, height: board.height };
  const underneath = { x: 0, y: below, width: board.width, height: board.height - below };
  const [beside, under] = [fitInto(toTheLeft, board, bounds), fitInto(underneath, board, bounds)];
  return beside.pixelsPerMeter > under.pixelsPerMeter ? beside : under;
}

function fitInto(area: Area, { width, height }: Size, { left, right, top, bottom }: Bounds): PlanScale {
  const pixelsPerMeter = Math.max(SMALLEST_SCALE, Math.min(area.width / (right - left), area.height / (bottom - top)));
  return {
    width,
    height,
    left: (left + right) / 2 - (area.x + area.width / 2) / pixelsPerMeter,
    top: (top + bottom) / 2 - (area.y + area.height / 2) / pixelsPerMeter,
    pixelsPerMeter,
  };
}

export function viewBoxOf({ left, top, width, height, pixelsPerMeter }: PlanScale): string {
  return `${left} ${top} ${width / pixelsPerMeter} ${height / pixelsPerMeter}`;
}

export function pixelAt({ left, top, pixelsPerMeter }: PlanScale, { x, z }: Spot): Pixel {
  return { x: (x - left) * pixelsPerMeter, y: (z - top) * pixelsPerMeter };
}

export function spotUnder(board: HTMLElement, scale: PlanScale, { clientX, clientY }: MouseEvent): Spot {
  const { left, top } = board.getBoundingClientRect();
  return {
    x: scale.left + clamp(clientX - left, 0, scale.width) / scale.pixelsPerMeter,
    z: scale.top + clamp(clientY - top, 0, scale.height) / scale.pixelsPerMeter,
  };
}
