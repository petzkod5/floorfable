import { useFrame } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import type { ReactNode } from "react";
import type { Color } from "three";

import type { SunPosition } from "../../../lib/sun.ts";
import type { LiftRef } from "../lift.ts";
import { Lifted } from "../Lifted.tsx";
import type { SkyLight } from "./sky-light.ts";
import type { Fade, Sky } from "./sky.ts";

const JUST_ABOVE_THE_LINES = -0.02;

type RealSkyProps = {
  sky: Sky;
  light: SkyLight;
  position: SunPosition;
  facing: number;
  flat: Color;
  fade: Fade;
  shown: () => number;
  lift: LiftRef;
};

export function RealSky({ sky, light, position, facing, flat, fade, shown, lift }: RealSkyProps): ReactNode {
  useLayoutEffect(() => {
    sky.setSun(position, facing, light);
    sky.setFlat(flat, fade);
  });
  useFrame(() => sky.setShown(shown()));
  const outOfSight = fade[1] * 4;
  return (
    <>
      <primitive object={sky.dome} />
      <Lifted lift={lift}>
        <primitive object={sky.haze} position-y={JUST_ABOVE_THE_LINES} scale={[outOfSight, 1, outOfSight]} />
      </Lifted>
    </>
  );
}
