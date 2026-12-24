import { MathUtils, Spherical } from "three";
import type { PerspectiveCamera, Quaternion, Vector3 } from "three";
import type { OrbitControls } from "three-stdlib";

import { frameHeight, turnShortest } from "./framing.ts";

export type Orbit = { target: Vector3; around: Spherical; fov: number };
export type Pose = { position: Vector3; quaternion: Quaternion; fov: number };
export type OrbitMove = { from: Orbit; to: Orbit; turnedFrom: Quaternion; seconds: number };

const MOVE_SECONDS = 1.1;
const LOOK_BACK_PACE = 1.6;
const FARTHER = 1.5;

export function poseOf({ position, quaternion, fov }: PerspectiveCamera): Pose {
  return { position: position.clone(), quaternion: quaternion.clone(), fov };
}

export function planMove({ position, quaternion, fov }: Pose, target: Vector3, to: Orbit): OrbitMove {
  const around = new Spherical().setFromVector3(position.clone().sub(target));
  const goal = { ...to, around: to.around.clone() };
  goal.around.theta = around.theta + turnShortest(goal.around.theta - around.theta);
  return { from: { target: target.clone(), around, fov }, to: goal, turnedFrom: quaternion, seconds: 0 };
}

export function takeMove(camera: PerspectiveCamera, controls: OrbitControls, move: OrbitMove): boolean {
  const share = MathUtils.smootherstep(move.seconds, 0, MOVE_SECONDS);
  place(camera, controls, between(move, share));
  camera.quaternion.slerpQuaternions(move.turnedFrom, camera.quaternion.clone(), Math.min(1, share * LOOK_BACK_PACE));
  return share === 1;
}

export function place(camera: PerspectiveCamera, controls: OrbitControls, { target, around, fov }: Orbit): void {
  controls.target.copy(target);
  controls.maxDistance = Math.max(controls.maxDistance, around.radius * FARTHER);
  camera.position.setFromSpherical(around).add(target);
  camera.fov = fov;
  camera.lookAt(target);
  camera.updateProjectionMatrix();
}

function between({ from, to }: OrbitMove, share: number): Orbit {
  const fov = MathUtils.lerp(from.fov, to.fov, share);
  const seen = MathUtils.lerp(frameHeight(from.around.radius, from.fov), frameHeight(to.around.radius, to.fov), share);
  const around = new Spherical(
    seen / frameHeight(1, fov),
    MathUtils.lerp(from.around.phi, to.around.phi, share),
    MathUtils.lerp(from.around.theta, to.around.theta, share),
  );
  return { target: from.target.clone().lerp(to.target, share), around, fov };
}
