import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import type { ReactNode } from "react";
import { Color, Object3D } from "three";

import type { Daylight } from "../../lib/daylight.ts";
import type { Plan } from "../../lib/plan/model.ts";
import type { Direction } from "../../lib/sun.ts";
import type { LiftRef } from "./lift.ts";
import { Lifted } from "./Lifted.tsx";
import type { RiseRef } from "./rise.ts";
import { Roof } from "./Roof.tsx";
import { useSunShadows } from "./use-sun-shadows.ts";

const SHADOW_PIXELS = 4096;
const SHADOW_MARGIN = 2;

type SunLampProps = {
  plan: Plan;
  reach: number;
  size: number;
  direction: Direction;
  light: Daylight["sun"];
  from: Daylight["sun"];
  progress: () => number;
  rise: RiseRef;
  lift: LiftRef;
};

export function SunLamp(props: SunLampProps): ReactNode {
  const { plan, size, direction, light, from, progress, rise, lift } = props;
  const [x, y, z] = direction;
  const reach = props.reach + SHADOW_MARGIN;
  const away = reach * 2;
  const far = away + size * 12;
  const texel = (reach * 2) / SHADOW_PIXELS;
  const { lamp, roof } = useSunShadows(rise);
  const goal = useMemo(() => new Color(), []);
  const target = useMemo(() => new Object3D(), []);

  useFrame(() => {
    lamp.current?.color.set(from.color).lerp(goal.set(light.color), progress());
  });

  return (
    <Lifted lift={lift}>
      <primitive object={target} />
      <directionalLight
        ref={lamp}
        target={target}
        castShadow
        shadow-autoUpdate={false}
        position={[x * away, y * away, z * away]}
        intensity={light.intensity}
        shadow-mapSize={[SHADOW_PIXELS, SHADOW_PIXELS]}
        shadow-bias={-0.01 / far}
        shadow-normalBias={texel * 1.5}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-near={0.1}
        shadow-camera-far={far}
      />
      <group ref={roof}>
        <Roof plan={plan} />
      </group>
    </Lifted>
  );
}
