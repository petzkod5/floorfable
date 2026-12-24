import { invalidate } from "@react-three/fiber";
import { DirectionalLight } from "three";
import type { Scene } from "three";

export function redrawShadows(scene: Scene): void {
  scene.traverse((object) => {
    if (object instanceof DirectionalLight && object.castShadow) {
      object.shadow.needsUpdate = true;
    }
  });
  invalidate();
}
