import type { Segment, Spot } from "../plan/geometry.ts";
import type { Plan, Room, Stair } from "../plan/model.ts";
import type { Fixed, SavedPlan, WallChoice } from "../plan/saved-plan.ts";
import type { OpeningKind, Pixel } from "../plan/schema.ts";
import { pointOnWall } from "../plan/walls.ts";

export type DrawnWall = Segment & { thickness: number; exterior: boolean; byHand?: WallChoice[] };
export type DrawnOpening = Segment & { kind: OpeningKind; isFront?: true };
export type DrawnRoom = Omit<Room, "area">;
export type Sketch = { walls: DrawnWall[]; openings: DrawnOpening[]; rooms: DrawnRoom[]; stairs: Stair[] };

export const EMPTY_SKETCH: Sketch = { walls: [], openings: [], rooms: [], stairs: [] };

export function sketchOf({ walls, rooms, stairs }: Plan): Sketch {
  return {
    walls: walls.map(({ start, end, thickness, exterior, byHand }) => ({
      start,
      end,
      thickness,
      exterior,
      ...(byHand && { byHand }),
    })),
    openings: walls.flatMap((wall) =>
      wall.openings.map(({ kind, from, to, isFront }) => ({
        kind,
        ...(isFront && { isFront }),
        start: pointOnWall(wall, from),
        end: pointOnWall(wall, to),
      })),
    ),
    rooms: rooms.map(({ name, kind, corners }) => ({ name, kind, corners })),
    stairs,
  };
}

export function toSavedPlan({ walls, openings, rooms, stairs }: Sketch, fixed: Fixed, notes: string[]): SavedPlan {
  const { center, metersPerPixel } = fixed;
  const toPixel = ({ x, z }: Spot): Pixel => ({ x: x / metersPerPixel + center.x, y: z / metersPerPixel + center.y });
  const endsOf = ({ start, end }: Segment): Record<"start" | "end", Pixel> => ({
    start: toPixel(start),
    end: toPixel(end),
  });
  return {
    problem: null,
    dimensions: [],
    estimated_width_meters: null,
    walls: walls.map((wall) => ({
      ...endsOf(wall),
      thickness: wall.thickness / metersPerPixel,
      exterior: wall.exterior,
      ...(wall.byHand && { byHand: wall.byHand }),
    })),
    openings: openings.map((opening) => ({ ...opening, ...endsOf(opening) })),
    rooms: rooms.map(({ name, kind, corners }) => ({ name, kind, corners: corners.map((corner) => toPixel(corner)) })),
    stairs: stairs.map(({ way, path, width }) => ({
      way,
      path: path.map((spot) => toPixel(spot)),
      width: width / metersPerPixel,
    })),
    notes,
    fixed,
  };
}
