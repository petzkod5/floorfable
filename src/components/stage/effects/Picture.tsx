import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import type { PerspectiveCamera } from "three";

import { ratioWhileMoving } from "../../../lib/pixel-budget.ts";
import { asWebGpu } from "../create-renderer.ts";
import type { EntryRef } from "../entry.ts";
import type { MotionRef } from "../motion.ts";
import { isDrawnPlainly, stepInUse } from "../pace-in-use.ts";
import { asPerspective } from "../perspective.ts";
import { focusOnHome, focusWhileWalking } from "./focus.ts";
import type { Focus } from "./focus.ts";
import type { FocusRef } from "./FocusPuller.tsx";
import { LivePicture } from "./live-picture.ts";
import type { Looks, Shot } from "./live-picture.ts";
import { PlainPicture } from "./plain-picture.ts";
import { useSteadyPicture } from "./use-steady-picture.ts";

type PictureProps = {
  motion: MotionRef;
  entry: EntryRef;
  walking: boolean;
  looks: Looks;
  homeRadius: number;
  walkFocus: FocusRef;
  hasSoft: boolean;
};

const INSTEAD_OF_FIBER = 1;

export function Picture(props: PictureProps): ReactNode {
  const { motion, entry, walking, looks, hasSoft } = props;
  const sharp = useLivePicture(looks);
  const soft = useLivePicture(looks);
  const plain = usePlainPicture();
  const steady = useSteadyPicture(sharp, looks.isHigh);
  const prepareBlur = usePreparedBlur(soft);

  useFrame((state) => {
    steady.stop();
    const { scene, size, gl } = state;
    const camera = asPerspective(state.camera);
    const openSky = walking ? entry.current.progress : 0;
    const focus = findLens(props, camera);
    const sharpest = gl.getPixelRatio();
    const softer = { scene, camera, focus, openSky, ratio: ratioWhileMoving(size, sharpest) };
    prepareBlur(walking && hasSoft ? softer : null);
    if (isDrawnPlainly(motion)) {
      plain.draw(scene, camera, stepInUse());
    } else if (hasSoft && motion.current.isMoving) {
      soft.draw(softer);
    } else {
      const shot = { scene, camera, focus, openSky, ratio: sharpest };
      sharp.draw(shot);
      if (!motion.current.isMoving) {
        steady.sharpen(shot);
      }
    }
  }, INSTEAD_OF_FIBER);

  return null;
}

function findLens({ entry, walking, homeRadius, walkFocus }: PictureProps, camera: PerspectiveCamera): Focus | null {
  if (!walking) {
    return focusOnHome(camera, homeRadius);
  }
  return walkFocus.current && focusWhileWalking(walkFocus.current.distance, entry.current.progress);
}

function usePreparedBlur(soft: LivePicture): (shot: Shot | null) => void {
  const prepared = useRef<LivePicture | null>(null);
  return (shot) => {
    if (shot?.focus && prepared.current !== soft) {
      prepared.current = soft;
      soft.draw(shot);
    }
  };
}

function useLivePicture({ isHigh, occlusion }: Looks): LivePicture {
  const gl = useThree((state) => state.gl);
  const picture = useMemo(() => new LivePicture(asWebGpu(gl), { isHigh, occlusion }), [gl, isHigh, occlusion]);
  useEffect(() => () => picture.dispose(), [picture]);
  return picture;
}

function usePlainPicture(): PlainPicture {
  const gl = useThree((state) => state.gl);
  const picture = useMemo(() => new PlainPicture(asWebGpu(gl)), [gl]);
  useEffect(() => () => picture.dispose(), [picture]);
  return picture;
}
