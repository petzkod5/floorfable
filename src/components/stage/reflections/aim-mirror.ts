import { Matrix4, Vector4, WebGPUCoordinateSystem } from "three";
import type { Camera, PerspectiveCamera, Plane } from "three";

export type Reflector = { plane: Plane; margin: number };

const CUT_BEHIND = 0.005;
const FLIP_UP = new Matrix4().makeScale(1, -1, 1);
const TO_PICTURE = new Matrix4().makeScale(0.5, -0.5, 1).setPosition(0.5, 0.5, 0);

export function aimMirror(
  mirror: PerspectiveCamera,
  camera: Camera,
  { plane, margin }: Reflector,
  toPicture: Matrix4,
): void {
  mirror.coordinateSystem = camera.coordinateSystem;
  mirror.matrixWorld.multiplyMatrices(flipThrough(plane), camera.matrixWorld).multiply(FLIP_UP);
  mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
  const lens = mirror.projectionMatrix.copy(camera.projectionMatrix);
  lens.elements[0] /= margin;
  lens.elements[5] /= margin;
  toPicture.multiplyMatrices(TO_PICTURE, lens).multiply(mirror.matrixWorldInverse).multiply(camera.matrixWorld);
  cutBehind(plane, lens, mirror);
  mirror.projectionMatrixInverse.copy(lens).invert();
}

export function fromPicture(mirror: PerspectiveCamera): Matrix4 {
  const { deepest, shift } = depthRange(mirror);
  const toClip = new Matrix4().makeScale(2, -2, deepest).setPosition(-1, 1, -shift);
  return new Matrix4().multiplyMatrices(mirror.matrixWorld, mirror.projectionMatrixInverse).multiply(toClip);
}

function flipThrough({ normal: { x, y, z }, constant }: Plane): Matrix4 {
  return new Matrix4().set(
    1 - 2 * x * x,
    -2 * x * y,
    -2 * x * z,
    -2 * x * constant,
    -2 * x * y,
    1 - 2 * y * y,
    -2 * y * z,
    -2 * y * constant,
    -2 * x * z,
    -2 * y * z,
    1 - 2 * z * z,
    -2 * z * constant,
    0,
    0,
    0,
    1,
  );
}

function cutBehind({ normal, constant }: Plane, { elements }: Matrix4, mirror: PerspectiveCamera): void {
  const { deepest, shift } = depthRange(mirror);
  const cut = new Vector4(normal.x, normal.y, normal.z, constant + CUT_BEHIND);
  cut.applyMatrix4(mirror.matrixWorld.clone().transpose());
  const farCorner = new Vector4(
    (Math.sign(cut.x) + elements[8]) / elements[0],
    (Math.sign(cut.y) + elements[9]) / elements[5],
    -1,
    (1 + elements[10]) / elements[14],
  );
  cut.multiplyScalar(deepest / cut.dot(farCorner));
  elements[2] = cut.x;
  elements[6] = cut.y;
  elements[10] = cut.z + shift;
  elements[14] = cut.w;
}

function depthRange({ coordinateSystem }: Camera): { deepest: number; shift: number } {
  return coordinateSystem === WebGPUCoordinateSystem ? { deepest: 1, shift: 0 } : { deepest: 2, shift: 1 };
}
