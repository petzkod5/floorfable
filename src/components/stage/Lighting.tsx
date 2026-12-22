import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import type { DirectionalLight } from "three";

import { daylight } from "../../lib/daylight.ts";
import type { Plan } from "../../lib/plan/model.ts";
import { sunAt, sunDirection } from "../../lib/sun.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { Roof } from "./Roof.tsx";
import { MAT, SKY } from "./stage-colors.ts";
import { useContextRestored } from "./use-context-restored.ts";

const SHADOW_PIXELS = 4096;
const SHADOW_MARGIN = 2;

export function EvenLight({ walking }: { walking: boolean }): ReactNode {
  return (
    <>
      <color attach="background" args={[walking ? SKY : MAT]} />
      <hemisphereLight args={["#ffffff", walking ? "#f1ede4" : "#b9c4ba", walking ? 2.3 : 2]} />
      <CornerLight color="#ffffff" intensity={0.8} />
    </>
  );
}

function CornerLight({ color, intensity }: { color: string; intensity: number }): ReactNode {
  return (
    <>
      <directionalLight position={[1, 1.6, 0.4]} color={color} intensity={intensity} />
      <directionalLight position={[-0.3, 0.6, -1]} color={color} intensity={intensity / 2} />
    </>
  );
}

export function Sunlight({ sun, plan, size }: { sun: SunSettings; plan: Plan; size: number }): ReactNode {
  const position = sunAt(sun);
  const [x, y, z] = sunDirection(position, sun.facing);
  const light = daylight(position.altitude);
  const reach = Math.hypot(plan.width, plan.depth) / 2 + SHADOW_MARGIN;
  const away = reach * 2;
  const far = away + size * 12;
  const texel = (reach * 2) / SHADOW_PIXELS;
  const lamp = useRef<DirectionalLight>(null);

  useLayoutEffect(() => redrawShadows(lamp.current));
  useContextRestored(() => redrawShadows(lamp.current));

  return (
    <>
      <color attach="background" args={[light.view]} />
      <fog attach="fog" args={[light.view, size * 6, size * 11]} />
      <hemisphereLight args={[light.sky.color, light.sky.bounce, light.sky.intensity]} />
      <CornerLight color={light.sky.color} intensity={light.sky.intensity * 0.3} />
      <directionalLight
        ref={lamp}
        castShadow
        shadow-autoUpdate={false}
        position={[x * away, y * away, z * away]}
        color={light.sun.color}
        intensity={light.sun.intensity}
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
      <Roof plan={plan} />
    </>
  );
}

function redrawShadows(lamp: DirectionalLight | null): void {
  if (lamp) {
    lamp.shadow.needsUpdate = true;
  }
}
