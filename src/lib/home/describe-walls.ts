import { roomsBeside } from "../draw/between-rooms.ts";
import { sketchOf } from "../draw/sketch.ts";
import { lengthOf } from "../draw/spans.ts";
import { stretchesOf } from "../draw/wall-stretches.ts";
import type { Level } from "../house/level.ts";
import { middleOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { roomIdsOf } from "./room-ids.ts";
import { round, roundSpot } from "./tidy.ts";

export type WallDescription = {
  at: Spot;
  start: Spot;
  end: Spot;
  length: number;
  thickness: number;
  isOutside: boolean;
  between: string[];
};

export function describeWalls({ placed }: Level): WallDescription[] {
  const sketch = sketchOf(placed);
  const ids = roomIdsOf(placed.rooms);
  return stretchesOf(sketch).map(({ wall, line }) => ({
    at: roundSpot(middleOf(line)),
    start: roundSpot(line.start),
    end: roundSpot(line.end),
    length: round(lengthOf(line)),
    thickness: round(wall.thickness),
    isOutside: wall.exterior,
    between: roomsBeside(line, wall.thickness, sketch.rooms).map((room) =>
      room ? (ids[sketch.rooms.indexOf(room)] ?? "outside") : "outside",
    ),
  }));
}
