import { clamp, distance, spotBetween } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";

export type Span = { from: number; to: number };

const NEARLY_PARALLEL = 0.06;
const SHORTEST_SHADOW = 0.02;

export function lengthOf({ start, end }: Segment): number {
  return distance(start, end);
}

export function spotAlong(line: Segment, along: number): Spot {
  return spotBetween(line.start, line.end, along / lengthOf(line));
}

export function partOfLine(line: Segment, { from, to }: Span): Segment {
  return { start: spotAlong(line, from), end: spotAlong(line, to) };
}

export function alongLine({ start, end }: Segment, spot: Spot): number {
  const length = lengthOf({ start, end });
  return ((spot.x - start.x) * (end.x - start.x) + (spot.z - start.z) * (end.z - start.z)) / length;
}

export function besideLine({ start, end }: Segment, spot: Spot): number {
  const length = lengthOf({ start, end });
  return ((spot.z - start.z) * (end.x - start.x) - (spot.x - start.x) * (end.z - start.z)) / length;
}

export function gapToLine(line: Segment, spot: Spot): number {
  return distance(spot, spotAlong(line, clamp(alongLine(line, spot), 0, lengthOf(line))));
}

export function areParallel(first: Segment, second: Segment): boolean {
  const cross =
    (first.end.x - first.start.x) * (second.end.z - second.start.z) -
    (first.end.z - first.start.z) * (second.end.x - second.start.x);
  return Math.abs(cross) / (lengthOf(first) * lengthOf(second)) < NEARLY_PARALLEL;
}

export function shadowOn(line: Segment, other: Segment, reach: number): Span[] {
  const isBeside = [other.start, other.end].every((spot) => Math.abs(besideLine(line, spot)) <= reach);
  if (!isBeside || !areParallel(line, other)) {
    return [];
  }
  const ends = [alongLine(line, other.start), alongLine(line, other.end)];
  const from = Math.max(0, Math.min(...ends));
  const to = Math.min(lengthOf(line), Math.max(...ends));
  return to - from > SHORTEST_SHADOW ? [{ from, to }] : [];
}

export function without(spans: Span[], cuts: Span[]): Span[] {
  let left = spans;
  for (const cut of cuts) {
    left = left.flatMap(({ from, to }) =>
      [
        { from, to: Math.min(to, cut.from) },
        { from: Math.max(from, cut.to), to },
      ].filter((span) => span.to > span.from),
    );
  }
  return left;
}

export function longerThan(shortest: number): (span: Span) => boolean {
  return ({ from, to }) => to - from > shortest;
}

export function overlapOf(first: Span, second: Span): Span[] {
  const both = { from: Math.max(first.from, second.from), to: Math.min(first.to, second.to) };
  return both.to > both.from ? [both] : [];
}

export function acrossLine({ start, end }: Segment): Spot {
  const length = lengthOf({ start, end });
  return { x: (start.z - end.z) / length, z: (end.x - start.x) / length };
}

export function sineBetween(first: Segment, second: Segment): number {
  const [one, other] = [acrossLine(first), acrossLine(second)];
  return one.x * other.z - one.z * other.x;
}

export function crossingOf(line: Segment, other: Segment): Spot {
  const speed = besideLine(other, line.end) - besideLine(other, line.start);
  return spotBetween(line.start, line.end, -besideLine(other, line.start) / speed);
}
