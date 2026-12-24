import { invalidate, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import type { OrbitControls } from "three-stdlib";

import { isSameShot, orbitFor } from "./framing.ts";
import type { Shot } from "./framing.ts";
import { place, planMove, poseOf, takeMove } from "./orbit-move.ts";
import type { OrbitMove, Pose } from "./orbit-move.ts";
import { asPerspective } from "./perspective.ts";
import { useViewShift } from "./use-view-shift.ts";

const LONGEST_FRAME = 0.05;
const BEFORE_CONTROLS = -2;
const WAS_PLACED = "wasPlaced";

export function CameraGuide({ shot }: { shot: Shot }): ReactNode {
  const camera = asPerspective(useThree((state) => state.camera));
  const controls = useThree(({ controls: current }) => (isOrbit(current) ? current : null));
  const view = useThree(({ size }) => size);
  const move = useRef<OrbitMove | null>(null);
  const reached = useRef<Shot | null>(null);
  const cameFrom = useRef<Pose | null>(null);
  useViewShift(camera, shot.inset);

  useLayoutEffect(() => {
    cameFrom.current = camera.userData[WAS_PLACED] === true ? poseOf(camera) : null;
  }, [camera]);

  useEffect(() => {
    if (!controls || view.width === 0 || isSameShot(reached.current, shot)) {
      return;
    }
    const goal = orbitFor(shot, view);
    if (reached.current === null && cameFrom.current === null) {
      place(camera, controls, goal);
    } else {
      move.current = planMove(cameFrom.current ?? poseOf(camera), controls.target, goal);
      controls.enabled = false;
    }
    cameFrom.current = null;
    reached.current = shot;
    camera.userData[WAS_PLACED] = true;
    invalidate();
  }, [camera, controls, view, shot]);

  useFrame((_, delta) => {
    if (!move.current || !controls) {
      return;
    }
    move.current.seconds += Math.min(delta, LONGEST_FRAME);
    if (takeMove(camera, controls, move.current)) {
      move.current = null;
      controls.enabled = true;
    }
    invalidate();
  }, BEFORE_CONTROLS);

  return null;
}

function isOrbit(controls: unknown): controls is OrbitControls {
  return typeof controls === "object" && controls !== null && "target" in controls && "getAzimuthalAngle" in controls;
}
