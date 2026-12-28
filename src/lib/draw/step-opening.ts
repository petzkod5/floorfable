import { middleOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { placeInWall } from "./place-in-wall.ts";
import type { DrawnOpening, Sketch } from "./sketch.ts";
import { alongLine, lengthOf, spotAlong } from "./spans.ts";

type Step = { opening: DrawnOpening; at: Spot; by: number };
type Stepped = { refusal: string } | { refusal: null; to: Spot; width: number };

const LEAST_PROGRESS = 0.005;

export function stepOpening(sketch: Sketch, { opening, at, by }: Step): Stepped {
  const along = alongLine(opening, at);
  const width = lengthOf(opening);
  const others = { ...sketch, openings: sketch.openings.filter((one) => one !== opening) };
  const wanted = { kind: opening.kind, at: spotAlong(opening, along + by), width, before: opening };
  const placed = placeInWall(others, wanted);
  if (placed.refusal !== null) {
    return placed;
  }
  const to = middleOf(placed.opening);
  const hasMoved = (alongLine(opening, to) - along) * Math.sign(by) > LEAST_PROGRESS;
  const strict = hasMoved ? placed : placeInWall(others, { ...wanted, staysPut: true });
  return strict.refusal === null ? { refusal: null, to, width } : strict;
}
