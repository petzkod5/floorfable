import { MathUtils, Vector3 } from "three";
import type { PerspectiveCamera } from "three";

import { takeViewpoint } from "./outlook.ts";
import { orbitOf } from "./use-viewpoint.ts";
import type { Controls } from "./use-viewpoint.ts";
import { RADIANS_PER_STEP } from "./view-turns.ts";
import type { Turn } from "./view-turns.ts";

const CLOSER_PER_STEP = 0.82;

export function turnAround({ left, up, closer }: Turn, camera: PerspectiveCamera, controls: Controls): void {
  const { minPolarAngle, maxPolarAngle, minDistance, maxDistance } = controls;
  const { target, offset } = orbitOf({ position: camera.position, target: controls.target });
  offset.theta -= left * RADIANS_PER_STEP;
  offset.phi = MathUtils.clamp(offset.phi - up * RADIANS_PER_STEP, minPolarAngle, maxPolarAngle);
  offset.radius = MathUtils.clamp(offset.radius * CLOSER_PER_STEP ** closer, minDistance, maxDistance);
  takeViewpoint(camera, { position: new Vector3().setFromSpherical(offset.makeSafe()).add(target), target });
}
