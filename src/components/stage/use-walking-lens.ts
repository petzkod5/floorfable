import { invalidate } from "@react-three/fiber";
import { useEffect } from "react";
import { PerspectiveCamera } from "three";
import type { Camera } from "three";

const WALKING_FOV = 70;

export function useWalkingLens(camera: Camera): void {
  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) {
      return;
    }
    const overviewFov = camera.fov;
    camera.fov = WALKING_FOV;
    camera.updateProjectionMatrix();
    invalidate();
    return () => {
      camera.fov = overviewFov;
      camera.updateProjectionMatrix();
    };
  }, [camera]);
}
