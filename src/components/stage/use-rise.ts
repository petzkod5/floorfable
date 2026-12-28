import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { RefObject } from "react";
import type { Object3D } from "three";

import { drawnHeight, lowestRise } from "../../lib/plan/rise.ts";
import type { RiseRef } from "./rise.ts";

export function useRise<Thing extends Object3D>(rise: RiseRef): RefObject<Thing | null> {
  const thing = useRef<Thing>(null);
  useFrame(() => {
    const share = lowestRise(rise.current.seconds);
    if (thing.current) {
      thing.current.visible = share > 0;
      thing.current.scale.setY(drawnHeight(share));
    }
  });
  return thing;
}
