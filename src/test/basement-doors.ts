import { buildHouse } from "../lib/house/house.ts";
import type { House } from "../lib/house/house.ts";
import { isFloorAt } from "../lib/house/level.ts";
import type { Level } from "../lib/house/level.ts";
import { directionFrom } from "../lib/house/ramps.ts";
import { buildPlan } from "../lib/plan/build.ts";
import type { Spot } from "../lib/plan/geometry.ts";
import type { Wall } from "../lib/plan/model.ts";
import { away } from "../lib/plan/path.ts";
import type { Point } from "../lib/plan/path.ts";
import { pointOnWall } from "../lib/plan/walls.ts";
import { box, sketchFrom } from "../lib/sample-sketch.ts";

type WayOut = { from: Point; way: Spot };

const WIDTH = 9;
const IN_FRONT = 0.6;
const BESIDE_THE_FRAME = 0.2;

export function homeWithBasementDoors(): House {
  const { outerWall, opening, room, stair } = sketchFrom([0, 0]);
  const rooms = [room("Den", "living", ...box(0, 0, 30, 14)), room("Gym", "other", ...box(0, 14, 14, 30))];
  const shell = {
    problem: null,
    estimated_width_meters: WIDTH,
    notes: [],
    dimensions: [],
    walls: [
      outerWall([0, 0], [30, 0]),
      outerWall([30, 0], [30, 14]),
      outerWall([14, 14], [30, 14]),
      outerWall([14, 14], [14, 30]),
      outerWall([14, 30], [0, 30]),
      outerWall([0, 30], [0, 0]),
    ],
  };
  const openings = [
    opening("door", [14.4, 14], [20.4, 14]),
    opening("door", [20.6, 14], [24, 14]),
    opening("door", [5, 0], [11, 0]),
    opening("window", [11.2, 0], [14, 0]),
    opening("door", [0, 0.4], [0, 4]),
    opening("door", [3, 30], [9, 30]),
  ];
  const below = { ...shell, openings, rooms, stairs: [stair("up", [18, 17], [18, 28])] };
  const greatRoom = room("Great room", "living", [0, 0], [30, 0], [30, 14], [14, 14], [14, 30], [0, 30]);
  const porch = room("Front porch", "outdoor", ...box(7, 30, 20, 36));
  const above = { ...shell, openings: [], rooms: [greatRoom, porch], stairs: [] };
  return buildHouse([
    { name: "Basement", storey: -1, plan: buildPlan(below) },
    { name: "Main floor", storey: 0, plan: buildPlan(above) },
  ]);
}

export function waysOut(level: Level): WayOut[] {
  return level.placed.walls.flatMap((wall) => {
    const way = outwardFrom(wall, level);
    return wall.openings
      .filter(({ kind }) => kind === "door")
      .flatMap(({ from, to }) => [from + BESIDE_THE_FRAME, (from + to) / 2, to - BESIDE_THE_FRAME])
      .map((at) => ({
        from: { ...away(pointOnWall(wall, at), way, -IN_FRONT), y: level.base },
        way: { x: way.x * IN_FRONT * 2, z: way.z * IN_FRONT * 2 },
      }));
  });
}

function outwardFrom(wall: Wall, level: Level): Spot {
  const along = directionFrom(wall.start, wall.end);
  const across = { x: along.z, z: -along.x };
  const isOutside = !isFloorAt(level, away(pointOnWall(wall, wall.length / 2), across, IN_FRONT));
  return isOutside ? across : { x: -across.x, z: -across.z };
}
