import { itemAt } from "../item-at.ts";
import { centroidOf, distance, middleOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import { distanceToWall, WALL_HEIGHT } from "../plan/walls.ts";
import { blockFaces, blockUnderFloor } from "./faces.ts";
import type { Face } from "./faces.ts";
import { isCoveredOutside, STOREY_HEIGHT } from "./level.ts";
import type { Level } from "./level.ts";
import { directionFrom } from "./ramps.ts";
import type { RoofFaces } from "./roof-shapes.ts";

const POST = 0.2;
const BESIDE_THE_HOUSE = 0.6;
const SHORTEST_BEAM = 0.3;

export function porchFaces(level: Level): RoofFaces {
  const trim = level.placed.rooms
    .filter((room) => isCoveredOutside(room))
    .flatMap(({ corners }) => [...postsOf(corners, level), ...beamsOf(corners, level)]);
  return { shingles: [], trim, walls: [] };
}

function postsOf(corners: Spot[], { placed, base }: Level): Face[] {
  const middle = centroidOf(corners);
  return corners
    .filter((corner) => placed.walls.every((wall) => distanceToWall(corner, wall) > BESIDE_THE_HOUSE))
    .flatMap((corner) => {
      const at = away(corner, directionFrom(corner, middle), POST);
      const box = { at, along: { x: 1, z: 0 }, width: POST, depth: POST };
      return blockFaces(box, { bottom: base, top: base + WALL_HEIGHT });
    });
}

function beamsOf(corners: Spot[], { placed, base }: Level): Face[] {
  return corners.flatMap((start, index) => {
    const end = itemAt(corners, (index + 1) % corners.length);
    const middle = middleOf({ start, end });
    const isAtHouse = placed.walls.some((wall) => distanceToWall(middle, wall) < BESIDE_THE_HOUSE);
    const width = distance(start, end);
    if (isAtHouse || width < SHORTEST_BEAM) {
      return [];
    }
    const box = { at: middle, along: directionFrom(start, end), width, depth: POST };
    return blockUnderFloor(box, { bottom: base + WALL_HEIGHT, top: base + STOREY_HEIGHT });
  });
}
