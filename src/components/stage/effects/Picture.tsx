import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";

import { ratioWhileMoving } from "../../../lib/pixel-budget.ts";
import { asWebGpu } from "../create-renderer.ts";
import type { MotionRef } from "../motion.ts";
import { isDrawnPlainly, stepInUse } from "../pace-in-use.ts";
import { asPerspective } from "../perspective.ts";
import { LivePicture } from "./live-picture.ts";
import type { Looks } from "./live-picture.ts";
import { PlainPicture } from "./plain-picture.ts";

type PictureProps = { motion: MotionRef; looks: Looks; focusReach: number | null; hasSoft: boolean };

const INSTEAD_OF_FIBER = 1;

export function Picture({ motion, looks, focusReach, hasSoft }: PictureProps): ReactNode {
  const sharp = useLivePicture(looks);
  const soft = useLivePicture(looks);
  const plain = usePlainPicture();

  useFrame((state) => {
    const { scene, size, gl } = state;
    const camera = asPerspective(state.camera);
    const sharpest = gl.getPixelRatio();
    if (isDrawnPlainly(motion)) {
      plain.draw(scene, camera, stepInUse());
    } else if (hasSoft && motion.current.isMoving) {
      soft.draw({ scene, camera, focusReach, ratio: ratioWhileMoving(size, sharpest) });
    } else {
      sharp.draw({ scene, camera, focusReach, ratio: sharpest });
    }
  }, INSTEAD_OF_FIBER);

  return null;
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
