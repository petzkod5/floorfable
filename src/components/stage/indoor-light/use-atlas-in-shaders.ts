import { invalidate, useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { Mesh } from "three";
import type { Scene } from "three";

import { readAtlas } from "./light-atlas.ts";
import { MeasuredMaterial } from "./measured-material.ts";

export function useAtlasInShaders(): void {
  const scene = useThree((state) => state.scene);
  useLayoutEffect(() => {
    makeShadersAgain(scene, true);
    return () => makeShadersAgain(scene, false);
  }, [scene]);
}

function makeShadersAgain(scene: Scene, isOn: boolean): void {
  readAtlas(isOn);
  scene.traverse((thing) => {
    if (thing instanceof Mesh && thing.material instanceof MeasuredMaterial) {
      thing.material.needsUpdate = true;
    }
  });
  invalidate();
}
