import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";
import type { DirectionalLight, Group } from "three";

import { drawnHeight, lowestRise, shadeAt } from "../../lib/plan/rise.ts";
import type { Direction } from "../../lib/sun.ts";
import type { RiseRef } from "./rise.ts";

const CLEARANCE_IN_TEXELS = 5;
const LOWEST_SUN = 0.05;

type SunView = { direction: Direction; texel: number };
type SunShadows = { lamp: RefObject<DirectionalLight | null>; roof: RefObject<Group | null> };

export function useSunShadows(rise: RiseRef, view: SunView): SunShadows {
  const lamp = useRef<DirectionalLight>(null);
  const roof = useRef<Group>(null);
  const drawnSeconds = useRef<number>(null);

  useLayoutEffect(() => {
    lamp.current?.shadow.camera.updateProjectionMatrix();
    redrawShadows(lamp.current);
  });

  useFrame(() => {
    const { seconds } = rise.current;
    if (drawnSeconds.current === seconds) {
      return;
    }
    drawnSeconds.current = seconds;
    if (roof.current) {
      raiseRoof(roof.current, lowestRise(seconds), view);
    }
    if (lamp.current) {
      lamp.current.shadow.intensity = shadeAt(seconds);
    }
    redrawShadows(lamp.current);
  });

  return { lamp, roof };
}

function raiseRoof(roof: Group, share: number, { direction, texel }: SunView): void {
  const [x, y, z] = direction;
  const towardsSun = ((1 - share) * CLEARANCE_IN_TEXELS * texel) / Math.max(y, LOWEST_SUN);
  roof.scale.setY(drawnHeight(share));
  roof.position.set(x, y, z).multiplyScalar(towardsSun);
}

function redrawShadows(lamp: DirectionalLight | null): void {
  if (lamp) {
    lamp.shadow.needsUpdate = true;
  }
}
