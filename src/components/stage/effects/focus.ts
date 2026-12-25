import { Vector3 } from "three";
import type { PerspectiveCamera } from "three";

import { halfViewOf } from "./lens.ts";

export type Focus = { nearest: number; furthest: number; aperture: number; mostBlur: number };

const BLUR_FROM_ABOVE = 0.003;
const BLURRED_AFTER = 3;
const CLOSEST = 0.01;
const WALKING_APERTURE = 0.05;
const BLUR_ON_A_WALK = 0.004;

export function focusOnHome(camera: PerspectiveCamera, homeRadius: number): Focus {
  camera.updateMatrixWorld();
  const ahead = -new Vector3().applyMatrix4(camera.matrixWorldInverse).z;
  const nearest = Math.max(CLOSEST, ahead - homeRadius);
  const furthest = Math.max(0, ahead) + homeRadius;
  const fullyBlurred = furthest + homeRadius * BLURRED_AFTER;
  const aperture = (BLUR_FROM_ABOVE * 4 * halfViewOf(camera).width) / (1 / furthest - 1 / fullyBlurred);
  return { nearest, furthest, aperture, mostBlur: BLUR_FROM_ABOVE };
}

export function focusWhileWalking(distance: number, openness: number): Focus {
  return {
    nearest: distance,
    furthest: distance,
    aperture: WALKING_APERTURE * openness,
    mostBlur: BLUR_ON_A_WALK,
  };
}
