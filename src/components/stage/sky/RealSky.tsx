import { useFrame } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import type { ReactNode } from "react";
import { Color } from "three";

import type { SunPosition } from "../../../lib/sun.ts";
import type { LiftRef } from "../lift.ts";
import { Lifted } from "../Lifted.tsx";
import type { SkyLight } from "./sky-light.ts";
import type { Fade, Sky } from "./sky.ts";

const JUST_ABOVE_THE_SHADOWS = -0.015;

type RealSkyProps = {
  sky: Sky;
  light: SkyLight;
  position: SunPosition;
  facing: number;
  fade: Fade;
  shown: () => number;
  lift: LiftRef;
};

export function RealSky({ sky, light, position, facing, fade, shown, lift }: RealSkyProps): ReactNode {
  useLayoutEffect(() => {
    sky.setSun(position, facing, light);
    sky.setFade(fade);
  });
  useFrame(({ scene }) => {
    if (scene.background instanceof Color) {
      sky.setFlat(scene.background);
    }
    sky.setShown(shown());
  });
  const outOfSight = fade[1] * 4;
  return (
    <>
      <primitive object={sky.dome} />
      <Lifted lift={lift}>
        <primitive object={sky.haze} position-y={JUST_ABOVE_THE_SHADOWS} scale={[outOfSight, 1, outOfSight]} />
      </Lifted>
    </>
  );
}
