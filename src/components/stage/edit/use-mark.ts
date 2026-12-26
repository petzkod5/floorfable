import { useMemo } from "react";

import type { Level } from "../../../lib/house/level.ts";
import type { NamedSurface } from "../../../lib/plan/paint/paintable-rooms.ts";
import type { Edge } from "../../../lib/plan/paint/surface-edges.ts";
import type { Point } from "../../../lib/plan/path.ts";
import type { Editing } from "./editing.ts";

export type Mark = { edges: Edge[]; middle: Point };

export function useMark(editing: Editing | null, level: Level | null, walking: boolean): Mark | null {
  const surface = editing?.choice?.step === "surfaces" ? editing.choice.surface : null;
  return useMemo(() => surface && level && markOf(surface, level, walking), [surface, level, walking]);
}

function markOf({ edges }: NamedSurface, { shift, base }: Level, walking: boolean): Mark {
  const place = ({ x, y, z }: Point): Point =>
    walking ? { x: x + shift.x, y: y + base, z: z + shift.z } : { x, y, z };
  const placed = edges.map(({ start, end }) => ({ start: place(start), end: place(end) }));
  return { edges: placed, middle: middleOf(placed.flatMap(({ start, end }) => [start, end])) };
}

function middleOf(points: Point[]): Point {
  const mean = (read: (point: Point) => number): number =>
    points.reduce((sum, point) => sum + read(point), 0) / points.length;
  return { x: mean(({ x }) => x), y: mean(({ y }) => y), z: mean(({ z }) => z) };
}
