import { itemAt } from "../../../lib/item-at.ts";
import { along, cross, unit } from "./chart.ts";
import type { Surface, Triple } from "./chart.ts";
import type { EarlierHome } from "./earlier-home.ts";
import type { HomeTracer } from "./home-tracer.ts";
import type { Outline } from "./lay-out-charts.ts";
import { NOT_THERE } from "./same-surfaces.ts";
import { directionsOver } from "./spread-rays.ts";

type Look = { directions: Triple[]; spotsOn: (triangle: Triple[]) => Triple[] };
type Outlook = { shares: Map<number, number>; sky: number };
type Views = Uint16Array<ArrayBuffer>;
type Sight = { tracer: HomeTracer; earlier: EarlierHome | null };
type View = (from: Triple, toward: Triple, ray: number) => number;

const FROM_MIDDLES: Look = { directions: directionsOver(16), spotsOn: (triangle) => [middleOf(triangle)] };
const FROM_CORNERS: Look = { directions: directionsOver(8), spotsOn: nearCorners };
const MOST_TRIANGLES = 6;
const OFF_THE_SURFACE = 0.005;
const INTO_THE_TRIANGLE = 0.15;
const ENOUGH_TO_BE_LIT = 0.1;
const ENOUGH_TO_BE_OUTSIDE = 0.25;
const COARSER_OUTSIDE = 2.5;
const COARSER_WHEN_HIDDEN = 5;
const MOST_VIEWS = MOST_TRIANGLES * FROM_MIDDLES.directions.length;
const NOTHING = 0;
const SKY = 1;
const FIRST_SURFACE = 2;

export function litOutlines(outlines: Outline[], sight: Sight): { lit: (Outline | null)[]; views: Views } {
  const views = new Uint16Array(outlines.length * MOST_VIEWS);
  const outlooks = outlines.map((outline, surface) => {
    const seen = viewsFrom(outline, FROM_MIDDLES, viewAsBefore(surface, sight));
    views.set(seen, surface * MOST_VIEWS);
    return outlookOf(seen);
  });
  const isInView = spreadLight(
    outlooks,
    outlines.map(({ surface }) => surface.isAlwaysLit),
  );
  const closer = outlines.map((outline, index) =>
    isInView[index] === true
      ? itemAt(outlooks, index)
      : outlookOf(viewsFrom(outline, FROM_CORNERS, viewNow(sight.tracer))),
  );
  const isLit = spreadLight(closer, isInView);
  const lit = outlines.map((outline, index) => {
    if (isLit[index] !== true) {
      return null;
    }
    const whenInView = itemAt(outlooks, index).sky > ENOUGH_TO_BE_OUTSIDE ? COARSER_OUTSIDE : 1;
    return coarser(outline, isInView[index] === true ? whenInView : COARSER_WHEN_HIDDEN);
  });
  return { lit, views };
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

function viewsFrom({ surface, corners }: Outline, { directions, spotsOn }: Look, view: View): number[] {
  const spots = someTriangles(corners).flatMap((triangle) => spotsOn(triangle));
  const rays = around(surface, directions);
  return spots.flatMap((spot, index) => {
    const from = along(spot, surface.facing, OFF_THE_SURFACE);
    return rays.map((toward, ray) => view(from, toward, index * rays.length + ray));
  });
}

function viewNow(tracer: HomeTracer): View {
  return (from, toward) => {
    const hit = tracer.look(from, toward);
    if (hit) {
      return hit.isInside ? NOTHING : FIRST_SURFACE + hit.surface;
    }
    return toward[1] <= 0 ? NOTHING : SKY;
  };
}

function viewAsBefore(surface: number, { tracer, earlier }: Sight): View {
  const lookNow = viewNow(tracer);
  const before = earlier?.surfaceBefore(surface) ?? NOT_THERE;
  if (!earlier || before === NOT_THERE) {
    return lookNow;
  }
  return (from, toward, ray) => {
    const seen = earlier.traced.views[before * MOST_VIEWS + ray] ?? NOTHING;
    if (!earlier.changes.isClear(from, toward)) {
      return lookNow(from, toward, ray);
    }
    return seen < FIRST_SURFACE ? seen : FIRST_SURFACE + earlier.surfaceNow(seen - FIRST_SURFACE);
  };
}

function outlookOf(views: number[]): Outlook {
  const shares: Outlook["shares"] = new Map();
  const share = 1 / views.length;
  let sky = 0;
  for (const view of views) {
    sky += view === SKY ? share : 0;
    if (view >= FIRST_SURFACE) {
      shares.set(view - FIRST_SURFACE, (shares.get(view - FIRST_SURFACE) ?? 0) + share);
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
