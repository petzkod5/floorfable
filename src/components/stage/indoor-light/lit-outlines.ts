import { along, cross, unit } from "./chart.ts";
import type { Surface, Triple } from "./chart.ts";
import type { HomeTracer } from "./home-tracer.ts";
import type { Outline } from "./lay-out-charts.ts";
import { directionsOver } from "./spread-rays.ts";

type Outlook = { shares: Map<number, number>; sky: number };

const RAYS = 16;
const MOST_TRIANGLES = 6;
const OFF_THE_SURFACE = 0.005;
const ENOUGH_TO_BE_IN_A_ROOM = 0.1;
const ENOUGH_TO_BE_OUTSIDE = 0.25;
const COARSER_OUTSIDE = 2.5;

const directions = directionsOver(RAYS);

export function litOutlines(outlines: Outline[], tracer: HomeTracer): (Outline | null)[] {
  const outlooks = outlines.map((outline) => lookAround(outline, tracer));
  const isLit = spreadFromRooms(outlines, outlooks);
  return outlines.map((outline, index) => {
    const isOutside = (outlooks[index]?.sky ?? 0) > ENOUGH_TO_BE_OUTSIDE;
    return isLit[index] === true ? coarser(outline, isOutside ? COARSER_OUTSIDE : 1) : null;
  });
}

function spreadFromRooms(outlines: Outline[], outlooks: Outlook[]): boolean[] {
  const isLit = outlines.map(({ surface }) => surface.isAlwaysLit);
  let waiting = [...outlooks.entries()].filter(([index]) => isLit[index] === false);
  let isSpreading = true;
  while (isSpreading) {
    const reached = waiting.filter(([, { shares }]) => shareOfLit(shares, isLit) > ENOUGH_TO_BE_IN_A_ROOM);
    for (const [index] of reached) {
      isLit[index] = true;
    }
    waiting = waiting.filter(([index]) => isLit[index] === false);
    isSpreading = reached.length > 0;
  }
  return isLit;
}

function shareOfLit(shares: Outlook["shares"], isLit: boolean[]): number {
  let sum = 0;
  for (const [surface, share] of shares) {
    sum += isLit[surface] === true ? share : 0;
  }
  return sum;
}

function lookAround({ surface, corners }: Outline, tracer: HomeTracer): Outlook {
  const shares: Outlook["shares"] = new Map();
  const every = Math.ceil(corners.length / 3 / MOST_TRIANGLES) * 3;
  const triangles = Math.ceil(corners.length / every);
  const share = 1 / (triangles * RAYS);
  let sky = 0;
  for (let first = 0; first < corners.length; first += every) {
    const from = along(middleOf(corners.slice(first, first + 3)), surface.facing, OFF_THE_SURFACE);
    for (const toward of around(surface)) {
      const hit = tracer.look(from, toward);
      sky += hit ? 0 : share;
      if (hit && !hit.isInside) {
        shares.set(hit.surface, (shares.get(hit.surface) ?? 0) + share);
      }
    }
  }
  return { shares, sky };
}

function around({ facing }: Surface): Triple[] {
  const across = unit(cross(facing, Math.abs(facing[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const up = cross(facing, across);
  return directions.map(([wide, high, ahead]) => along(along(along([0, 0, 0], across, wide), up, high), facing, ahead));
}

function middleOf(corners: Triple[]): Triple {
  let sum: Triple = [0, 0, 0];
  for (const corner of corners) {
    sum = along(sum, corner, 1 / corners.length);
  }
  return sum;
}

function coarser({ surface, corners }: Outline, times: number): Outline {
  return { surface: { ...surface, spacing: surface.spacing * times }, corners };
}
