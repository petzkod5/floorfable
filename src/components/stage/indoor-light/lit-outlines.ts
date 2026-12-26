import { itemAt } from "../../../lib/item-at.ts";
import { along, cross, unit } from "./chart.ts";
import type { Surface, Triple } from "./chart.ts";
import type { HomeTracer } from "./home-tracer.ts";
import type { Outline } from "./lay-out-charts.ts";
import { directionsOver } from "./spread-rays.ts";

type Look = { directions: Triple[]; spotsOn: (triangle: Triple[]) => Triple[] };
type Outlook = { shares: Map<number, number>; sky: number };

const FROM_MIDDLES: Look = { directions: directionsOver(16), spotsOn: (triangle) => [middleOf(triangle)] };
const FROM_CORNERS: Look = { directions: directionsOver(8), spotsOn: nearCorners };
const MOST_TRIANGLES = 6;
const OFF_THE_SURFACE = 0.005;
const INTO_THE_TRIANGLE = 0.15;
const ENOUGH_TO_BE_LIT = 0.1;
const ENOUGH_TO_BE_OUTSIDE = 0.25;
const COARSER_OUTSIDE = 2.5;
const COARSER_WHEN_HIDDEN = 5;

export function litOutlines(outlines: Outline[], tracer: HomeTracer): (Outline | null)[] {
  const outlooks = outlines.map((outline) => lookAround(outline, FROM_MIDDLES, tracer));
  const isInView = spreadLight(
    outlooks,
    outlines.map(({ surface }) => surface.isAlwaysLit),
  );
  const closer = outlines.map((outline, index) =>
    isInView[index] === true ? itemAt(outlooks, index) : lookAround(outline, FROM_CORNERS, tracer),
  );
  const isLit = spreadLight(closer, isInView);
  return outlines.map((outline, index) => {
    if (isLit[index] !== true) {
      return null;
    }
    const whenInView = itemAt(outlooks, index).sky > ENOUGH_TO_BE_OUTSIDE ? COARSER_OUTSIDE : 1;
    return coarser(outline, isInView[index] === true ? whenInView : COARSER_WHEN_HIDDEN);
  });
}

function spreadLight(outlooks: Outlook[], from: boolean[]): boolean[] {
  const isLit = [...from];
  const passesOn = outlooks.map(({ sky }, index) => from[index] === true || sky <= ENOUGH_TO_BE_OUTSIDE);
  const isSource = (surface: number): boolean => isLit[surface] === true && passesOn[surface] === true;
  let waiting = [...outlooks.entries()].filter(([index]) => isLit[index] === false);
  let isSpreading = true;
  while (isSpreading) {
    const reached = waiting.filter(([, outlook]) => shareSeen(outlook, isSource) > ENOUGH_TO_BE_LIT);
    for (const [index] of reached) {
      isLit[index] = true;
    }
    waiting = waiting.filter(([index]) => isLit[index] === false);
    isSpreading = reached.length > 0;
  }
  return isLit;
}

function shareSeen({ shares, sky }: Outlook, isSource: (surface: number) => boolean): number {
  let sum = sky;
  for (const [surface, share] of shares) {
    sum += isSource(surface) ? share : 0;
  }
  return sum;
}

function lookAround({ surface, corners }: Outline, { directions, spotsOn }: Look, tracer: HomeTracer): Outlook {
  const shares: Outlook["shares"] = new Map();
  const spots = someTriangles(corners).flatMap((triangle) => spotsOn(triangle));
  const rays = around(surface, directions);
  const share = 1 / (spots.length * rays.length);
  let sky = 0;
  for (const spot of spots) {
    const from = along(spot, surface.facing, OFF_THE_SURFACE);
    for (const toward of rays) {
      const hit = tracer.look(from, toward);
      sky += hit || toward[1] <= 0 ? 0 : share;
      if (hit && !hit.isInside) {
        shares.set(hit.surface, (shares.get(hit.surface) ?? 0) + share);
      }
    }
  }
  return { shares, sky };
}

function someTriangles(corners: Triple[]): Triple[][] {
  const every = Math.ceil(corners.length / 3 / MOST_TRIANGLES) * 3;
  const triangles = Math.ceil(corners.length / every);
  return Array.from({ length: triangles }, (_, index) => corners.slice(index * every, index * every + 3));
}

function nearCorners(triangle: Triple[]): Triple[] {
  const middle = middleOf(triangle);
  return triangle.map((corner) => along(along([0, 0, 0], corner, 1 - INTO_THE_TRIANGLE), middle, INTO_THE_TRIANGLE));
}

function middleOf(corners: Triple[]): Triple {
  let sum: Triple = [0, 0, 0];
  for (const corner of corners) {
    sum = along(sum, corner, 1 / corners.length);
  }
  return sum;
}

function around({ facing }: Surface, directions: Triple[]): Triple[] {
  const across = unit(cross(facing, Math.abs(facing[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const up = cross(facing, across);
  return directions.map(([wide, high, ahead]) => along(along(along([0, 0, 0], across, wide), up, high), facing, ahead));
}

function coarser({ surface, corners }: Outline, times: number): Outline {
  return { surface: { ...surface, spacing: surface.spacing * times }, corners };
}
