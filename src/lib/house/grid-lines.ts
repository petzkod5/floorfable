import type { Spot } from "../plan/geometry.ts";

type Span = { from: number; to: number };

export function gridLines(cells: number, cell: number, holes: Spot[][]): number[] {
  const reach = (cells * cell) / 2;
  const turned = holes.map((hole) => hole.map(({ x, z }) => ({ x: z, z: x })));
  return Array.from({ length: cells + 1 }, (_, index) => index * cell - reach).flatMap((at) => [
    ...spansOutside(at, reach, holes).flatMap(({ from, to }) => [at, 0, from, at, 0, to]),
    ...spansOutside(at, reach, turned).flatMap(({ from, to }) => [from, 0, at, to, 0, at]),
  ]);
}

function spansOutside(at: number, reach: number, holes: Spot[][]): Span[] {
  let spans: Span[] = [{ from: -reach, to: reach }];
  for (const hole of holes) {
    const gap = crossingOf(at, hole);
    spans = gap ? spans.flatMap((span) => without(span, gap)) : spans;
  }
  return spans;
}

function crossingOf(at: number, hole: Spot[]): Span | null {
  const crossed = hole.flatMap((start, index) => {
    const end = hole[(index + 1) % hole.length] ?? start;
    const isCrossed = start.x > at !== end.x > at;
    return isCrossed ? [start.z + ((end.z - start.z) * (at - start.x)) / (end.x - start.x)] : [];
  });
  return crossed.length > 0 ? { from: Math.min(...crossed), to: Math.max(...crossed) } : null;
}

function without({ from, to }: Span, gap: Span): Span[] {
  return [
    { from, to: Math.min(to, gap.from) },
    { from: Math.max(from, gap.to), to },
  ].filter((span) => span.to > span.from);
}
