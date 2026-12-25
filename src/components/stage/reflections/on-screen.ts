import { Box2, Vector2, Vector4 } from "three";
import type { Matrix4, Vector3 } from "three";

export type OnScreen = { share: number; bounds: Box2 };
type Edge = (corner: Vector4) => number;

const NEAREST = 0.05;
const WHOLE_VIEW = 4;
const EDGES: Edge[] = [
  ({ w }) => w - NEAREST,
  ({ x, w }) => w - x,
  ({ x, w }) => w + x,
  ({ y, w }) => w - y,
  ({ y, w }) => w + y,
];

export function findOnScreen(corners: Vector3[], toClip: Matrix4): OnScreen {
  let shape = corners.map(({ x, y, z }) => new Vector4(x, y, z, 1).applyMatrix4(toClip));
  for (const edge of EDGES) {
    shape = cutOff(shape, edge);
  }
  const outline = shape.map(({ x, y, w }) => new Vector2(x / w, y / w));
  return { share: areaOf(outline) / WHOLE_VIEW, bounds: new Box2().setFromPoints(outline) };
}

function cutOff(shape: Vector4[], edge: Edge): Vector4[] {
  return shape.flatMap((corner, index) => {
    const next = shape[(index + 1) % shape.length] ?? corner;
    const here = edge(corner);
    const there = edge(next);
    const kept = here >= 0 ? [corner] : [];
    return here >= 0 === there >= 0 ? kept : [...kept, corner.clone().lerp(next, here / (here - there))];
  });
}

function areaOf(outline: Vector2[]): number {
  const twice = outline.reduce(
    (sum, corner, index) => sum + corner.cross(outline[(index + 1) % outline.length] ?? corner),
    0,
  );
  return Math.abs(twice) / 2;
}
