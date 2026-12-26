import type { OrbitControls } from "@react-three/drei";
import { invalidate, useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import type { ComponentRef, RefObject } from "react";
import { MathUtils, Spherical, Vector3 } from "three";
import type { PerspectiveCamera } from "three";

import { takeViewpoint } from "./outlook.ts";
import type { Viewpoint } from "./outlook.ts";
import { asPerspective } from "./perspective.ts";
import { prefersStillness } from "./prefers-stillness.ts";

export type Controls = ComponentRef<typeof OrbitControls>;
type Orbit = { target: Vector3; offset: Spherical };
type Journey = { from: Orbit; to: Orbit; seconds: number };
type ViewpointControl = {
  jumpTo: (viewpoint: Viewpoint) => void;
  glideTo: (viewpoint: Viewpoint) => void;
  letGo: () => void;
  isUntouched: () => boolean;
};

export const AFTER_CONTROLS = -0.9;
const GLIDE_SECONDS = 0.8;
const FIRST_FRAME = 1 / 60;
const LONGEST_FRAME = 0.1;
const NEAR = 0.01;
const ROOM_TO_ZOOM_OUT = 1.2;

export function useViewpoint(controls: RefObject<Controls | null>, farthest: number): ViewpointControl {
  const camera = asPerspective(useThree((state) => state.camera));
  const start = useRef<Viewpoint>(null);
  const journey = useRef<Journey>(null);

  function stand(viewpoint: Viewpoint): void {
    takeViewpoint(camera, viewpoint);
    controls.current?.target.copy(viewpoint.target);
  }

  function startFrom(viewpoint: Viewpoint): void {
    start.current = viewpoint;
    journey.current = null;
    if (controls.current) {
      const distance = viewpoint.position.distanceTo(viewpoint.target);
      controls.current.maxDistance = Math.max(farthest, distance * ROOM_TO_ZOOM_OUT);
    }
    invalidate();
  }

  useFrame((_, delta) => {
    const { current } = journey;
    if (!current || !start.current) {
      return;
    }
    current.seconds += current.seconds === 0 ? FIRST_FRAME : Math.min(delta, LONGEST_FRAME);
    if (current.seconds >= GLIDE_SECONDS) {
      journey.current = null;
      stand(start.current);
    } else {
      stand(partOfTheWay(current));
    }
    invalidate();
  }, AFTER_CONTROLS);

  return {
    jumpTo: (viewpoint) => {
      startFrom(viewpoint);
      stand(viewpoint);
    },
    glideTo: (viewpoint) => {
      startFrom(viewpoint);
      if (controls.current) {
        stopTurning(controls.current, camera);
      }
      if (!controls.current || prefersStillness()) {
        stand(viewpoint);
        return;
      }
      const from = orbitOf({ position: camera.position, target: controls.current.target });
      journey.current = { from, to: orbitOf(viewpoint), seconds: 0 };
    },
    letGo: () => {
      journey.current = null;
    },
    isUntouched: () =>
      start.current === null ||
      journey.current !== null ||
      (camera.position.distanceTo(start.current.position) < NEAR &&
        controls.current?.target.distanceTo(start.current.target) === 0),
  };
}

function stopTurning(controls: Controls, camera: PerspectiveCamera): void {
  const position = camera.position.clone();
  const target = controls.target.clone();
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  controls.target.copy(target);
  takeViewpoint(camera, { position, target });
}

export function orbitOf({ position, target }: Viewpoint): Orbit {
  return { target: target.clone(), offset: new Spherical().setFromVector3(position.clone().sub(target)) };
}

function partOfTheWay({ from, to, seconds }: Journey): Viewpoint {
  const share = MathUtils.smootherstep(seconds, 0, GLIDE_SECONDS);
  const target = from.target.clone().lerp(to.target, share);
  const shortestTurn = MathUtils.euclideanModulo(to.offset.theta - from.offset.theta + Math.PI, 2 * Math.PI) - Math.PI;
  const offset = new Spherical(
    MathUtils.lerp(from.offset.radius, to.offset.radius, share),
    MathUtils.lerp(from.offset.phi, to.offset.phi, share),
    from.offset.theta + shortestTurn * share,
  );
  return { position: new Vector3().setFromSpherical(offset).add(target), target };
}
