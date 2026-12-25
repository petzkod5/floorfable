import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color } from "three";

import type { EntryRef } from "./entry.ts";
import { GroundMaterial } from "./ground-material.ts";

export function useGroundMaterial(walking: boolean, entry: EntryRef): GroundMaterial {
  const material = useMemo(() => new GroundMaterial(), []);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ scene }) => {
    if (scene.background instanceof Color) {
      material.match(scene.background, walking ? entry.current.progress : 0);
    }
  });
  return material;
}
