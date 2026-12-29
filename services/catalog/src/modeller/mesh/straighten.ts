import type { Pose } from "../generator.ts";
import { itemWithMost, sumOf } from "../tally.ts";
import { boundsOf, changeMesh, facesOf } from "./mesh.ts";
import type { Face, Mesh } from "./mesh.ts";
import { degrees, leanBy, radians, turnBy } from "./vector.ts";

export type Straight = { mesh: Mesh; seenFrom: Direction };
type Direction = { azimuth: number; elevation: number };

const MAX_LEAN = 60;
const LEAN_STEP = 0.5;
const MAX_TURN = 45;
const TURN_STEP = 0.5;
const SHARPNESS = 24;
const NEARLY_VERTICAL = 0.05;
const NEARLY_SIDEWAYS = 0.9;
const STRAIGHT_IS_LIKELIER = 0.0001;

export function straighten(mesh: Mesh, pose: Pose): Straight {
  const lean = pose === "as-photographed" ? findLean(mesh) : 0;
  const level = changeMesh(mesh, leanBy(lean));
  const turn = findTurn(level);
  return { mesh: centre(changeMesh(level, turnBy(turn))), seenFrom: directionAfter(lean, turn) };
}

export function centre(mesh: Mesh): Mesh {
  const { min, max } = boundsOf(mesh);
  const middle = { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 };
  return changeMesh(
    mesh,
    ({ x, y, z }) => ({ x: x - middle.x, y: y - middle.y, z: z - middle.z }),
    (normal) => normal,
  );
}

function findLean(mesh: Mesh): number {
  const faces = facesOf(mesh);
  return bestAngle(MAX_LEAN, LEAN_STEP, (angle) => scoreLean(faces, angle));
}

function findTurn(mesh: Mesh): number {
  const walls = facesOf(mesh)
    .filter(({ normal }) => Math.hypot(normal.x, normal.z) > NEARLY_SIDEWAYS)
    .map(({ normal, area }) => ({ angle: Math.atan2(normal.x, normal.z), area }));
  return bestAngle(MAX_TURN, TURN_STEP, (angle) =>
    sumOf(walls, (wall) => wall.area * Math.cos(2 * (wall.angle + radians(angle))) ** SHARPNESS),
  );
}

function directionAfter(lean: number, turn: number): Direction {
  const { x, y, z } = turnBy(turn)(leanBy(lean)({ x: 0, y: 0, z: 1 }));
  return { azimuth: degrees(Math.atan2(x, z)), elevation: degrees(Math.asin(y)) };
}

function scoreLean(faces: readonly Face[], angle: number): number {
  const lean = leanBy(angle);
  return sumOf(faces, ({ normal, area }) => {
    const up = Math.abs(lean(normal).y);
    return area * (up ** SHARPNESS + (up < NEARLY_VERTICAL ? 1 : 0));
  });
}

function bestAngle(max: number, step: number, score: (angle: number) => number): number {
  const angles = Array.from({ length: (2 * max) / step + 1 }, (_, index) => index * step - max);
  return itemWithMost(angles, (angle) => score(angle) * (1 - Math.abs(angle) * STRAIGHT_IS_LIKELIER));
}
