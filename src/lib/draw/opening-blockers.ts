import type { Segment } from "../plan/geometry.ts";
import { crosses } from "./outlines.ts";
import type { DrawnWall, Sketch } from "./sketch.ts";
import { alongLine, besideLine, crossingOf, lengthOf, shadowOn, without } from "./spans.ts";
import type { Span } from "./spans.ts";

export type Blocker = { span: Span; fault: string };

const FROM_CORNER = 0.08;
const BETWEEN_OPENINGS = 0.1;
const MEETING = 0.35;

export function blockersIn(
  wall: DrawnWall,
  { walls, openings }: Pick<Sketch, "walls" | "openings">,
  before?: Segment,
): Blocker[] {
  const own = before ? shadowOn(wall, before, MEETING) : [];
  const taken = openings.flatMap((opening) =>
    shadowOn(wall, opening, MEETING).map((span) => ({
      span: widen(span, BETWEEN_OPENINGS),
      fault: `would overlap the ${opening.kind} there`,
    })),
  );
  const ends = [
    { from: -Infinity, to: FROM_CORNER },
    { from: lengthOf(wall) - FROM_CORNER, to: Infinity },
  ].map((span) => ({ span, fault: "would reach past the end of the wall" }));
  const others = walls.filter((other) => other !== wall);
  const meeting = others
    .flatMap((other) => [...whereItMeets(wall, other), ...whereItCrosses(wall, other)])
    .map((span) => ({ span, fault: "would stand where another wall meets this one" }));
  return [...taken, ...ends, ...meeting].flatMap(({ span, fault }) =>
    without([span], own).map((rest) => ({ span: rest, fault })),
  );
}

export function whereItMeets(wall: Segment, { start, end, thickness }: DrawnWall): Span[] {
  return [start, end]
    .filter((spot) => Math.abs(besideLine(wall, spot)) < MEETING)
    .map((spot) => alongLine(wall, spot))
    .filter((along) => along > 0 && along < lengthOf(wall))
    .map((along) => widen({ from: along, to: along }, thickness / 2 + FROM_CORNER));
}

function whereItCrosses(wall: Segment, other: DrawnWall): Span[] {
  if (!crosses(wall, other)) {
    return [];
  }
  const along = alongLine(wall, crossingOf(wall, other));
  return [widen({ from: along, to: along }, other.thickness / 2 + FROM_CORNER)];
}

function widen({ from, to }: Span, by: number): Span {
  return { from: from - by, to: to + by };
}
