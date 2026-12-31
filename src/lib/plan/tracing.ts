import type { OpeningKind, Pixel, RawPlan, RoomKind } from "./schema.ts";

export type Tracing = {
  problem: string | null;
  measurements: { meters: number; line: number[] }[];
  guessed_width: number | null;
  outer_walls: number[][];
  inner_walls: number[][];
  doors: number[][];
  windows: number[][];
  passages: number[][];
  rooms: { name: string; kind: RoomKind; outline: number[] }[];
  stairs: { way: "up" | "down"; width: number; path: number[] }[];
  notes: string[];
};
type PixelSegment = { start: Pixel; end: Pixel };

export function planFromTracing(tracing: Tracing): RawPlan {
  return {
    problem: tracing.problem,
    dimensions: tracing.measurements.flatMap(({ meters, line: numbers }) =>
      toSegments(numbers).map((segment) => ({ meters, ...segment })),
    ),
    estimated_width_meters: tracing.guessed_width,
    walls: [...unpackWalls(tracing.outer_walls, true), ...unpackWalls(tracing.inner_walls, false)],
    openings: [
      ...unpackOpenings(tracing.doors, "door"),
      ...unpackOpenings(tracing.windows, "window"),
      ...unpackOpenings(tracing.passages, "passage"),
    ],
    rooms: tracing.rooms.map(({ name, kind, outline }) => ({ name, kind, corners: toPixels(outline) })),
    stairs: tracing.stairs.map(({ way, width, path }) => ({ way, width, path: toPixels(path) })),
    notes: tracing.notes,
  };
}

function unpackWalls(lines: number[][], exterior: boolean): RawPlan["walls"] {
  return lines.flatMap((numbers) =>
    toSegments(numbers).map((segment) => ({ ...segment, thickness: numbers[4] ?? 0, exterior })),
  );
}

function unpackOpenings(lines: number[][], kind: OpeningKind): RawPlan["openings"] {
  return lines.flatMap((numbers) => toSegments(numbers).map((segment) => ({ kind, ...segment })));
}

function toSegments(numbers: number[]): PixelSegment[] {
  const [start, end] = toPixels(numbers);
  return start && end ? [{ start, end }] : [];
}

function toPixels(numbers: number[]): Pixel[] {
  return numbers.flatMap((x, index) => {
    const y = numbers[index + 1];
    return index % 2 === 0 && y !== undefined ? [{ x, y }] : [];
  });
}
