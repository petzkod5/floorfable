import type { Found } from "./FoundParts.tsx";

type Size = { width: number; height: number };

const STROKES_ALONG_PICTURE = 160;
const STROKES_ALONG_OPENING = 7;
const MOST_STROKES_ALONG_PICTURE = 400;

export function strokeFor({ openings }: Found, { width, height }: Size): number {
  const longest = Math.max(width, height);
  const lengths = openings
    .map(({ start, end }) => Math.hypot(end.x - start.x, end.y - start.y))
    .toSorted((first, second) => first - second);
  const usualLength = lengths[Math.floor(lengths.length / 2)] ?? longest;
  const stroke = Math.min(longest / STROKES_ALONG_PICTURE, usualLength / STROKES_ALONG_OPENING);
  return Math.max(stroke, longest / MOST_STROKES_ALONG_PICTURE);
}
