import { Matrix4, Vector4, WebGPUCoordinateSystem } from "three";
import type { Camera, PerspectiveCamera } from "three";

const CUT_HEIGHT = -0.005;
const MARGIN = 1.15;
const FLIP_UP = new Matrix4().makeScale(1, -1, 1);
const TO_PICTURE = new Matrix4().makeScale(0.5, -0.5, 1).setPosition(0.5, 0.5, 0);

export function aimMirror(mirror: PerspectiveCamera, camera: Camera, toPicture: Matrix4): void {
  mirror.coordinateSystem = camera.coordinateSystem;
  mirror.matrixWorld.multiplyMatrices(FLIP_UP, camera.matrixWorld).multiply(FLIP_UP);
  mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
  const lens = mirror.projectionMatrix.copy(camera.projectionMatrix);
  lens.elements[0] /= MARGIN;
  lens.elements[5] /= MARGIN;
  toPicture.multiplyMatrices(TO_PICTURE, lens).multiply(mirror.matrixWorldInverse).multiply(camera.matrixWorld);
  cutAtFloor(lens, mirror);
  mirror.projectionMatrixInverse.copy(lens).invert();
}

export function fromPicture(mirror: PerspectiveCamera): Matrix4 {
  const { deepest, shift } = depthRange(mirror);
  const toClip = new Matrix4().makeScale(2, -2, deepest).setPosition(-1, 1, -shift);
  return new Matrix4().multiplyMatrices(mirror.matrixWorld, mirror.projectionMatrixInverse).multiply(toClip);
}

function cutAtFloor({ elements }: Matrix4, mirror: PerspectiveCamera): void {
  const { deepest, shift } = depthRange(mirror);
  const cut = new Vector4(0, 1, 0, -CUT_HEIGHT).applyMatrix4(mirror.matrixWorld.clone().transpose());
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
