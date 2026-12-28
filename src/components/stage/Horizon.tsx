import { invalidate, useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import type { ReactNode } from "react";
import type { PerspectiveCamera } from "three";

import { asPerspective } from "./perspective.ts";

const FAR_IN_SIZES = 12;

export function Horizon({ size }: { size: number }): ReactNode {
  const camera = asPerspective(useThree((state) => state.camera));

  useLayoutEffect(() => {
    setFar(camera, size * FAR_IN_SIZES);
    invalidate();
  }, [camera, size]);

  return null;
}

function setFar(camera: PerspectiveCamera, far: number): void {
  camera.far = far;
  camera.updateProjectionMatrix();
}
