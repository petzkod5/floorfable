import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import type { ReactNode } from "react";
import { Color, Object3D } from "three";

import type { Daylight } from "../../lib/daylight.ts";
import type { Plan } from "../../lib/plan/model.ts";
import type { Direction } from "../../lib/sun.ts";
import { useQuality } from "../quality/use-quality.ts";
import type { LiftRef } from "./lift.ts";
import { Lifted } from "./Lifted.tsx";
import type { RiseRef } from "./rise.ts";
import { Roof } from "./Roof.tsx";
import { useIsTurning } from "./sun/use-is-turning.ts";
import { useShadowKind } from "./sun/use-shadow-kind.ts";
import { useSunShadows } from "./use-sun-shadows.ts";
import { SEEN_BY_THE_SUN } from "./view-layers.ts";

const NEAR = 0.1;
const SHADOW_MARGIN = 2;
const WIDER_WHILE_TURNING = 2;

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
  const isHigh = useQuality() === "high";
  const isTurning = useIsTurning(direction);
  const edge = isHigh && isTurning ? reach * WIDER_WHILE_TURNING : reach;
  const { quality, pixels, filter } = useShadowKind({ across: edge * 2, depth: far - NEAR, direction });
  const texel = (edge * 2) / pixels;
  const { lamp, roof } = useSunShadows(rise, { direction, texel });
  const goal = useMemo(() => new Color(), []);
  const target = useMemo(() => new Object3D(), []);

  useFrame(() => {
    lamp.current?.color.set(from.color).lerp(goal.set(light.color), progress());
  });

  return (
    <Lifted lift={lift}>
      <primitive object={target} />
      <directionalLight
        key={quality}
        ref={lamp}
        target={target}
        castShadow
        shadow-autoUpdate={false}
        position={[x * away, y * away, z * away]}
        intensity={light.intensity}
        shadow-mapSize={[pixels, pixels]}
        shadow-filterNode={filter}
        shadow-bias={-0.01 / far}
        shadow-normalBias={texel * 1.5}
        shadow-camera-left={-edge}
        shadow-camera-right={edge}
        shadow-camera-top={edge}
        shadow-camera-bottom={-edge}
        shadow-camera-near={NEAR}
        shadow-camera-far={far}
        shadow-camera-layers-mask={SEEN_BY_THE_SUN}
      />
      <group ref={roof}>
        <Roof plan={plan} />
      </group>
    </Lifted>
  );
}
