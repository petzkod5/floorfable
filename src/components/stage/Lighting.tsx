import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import type { Color, DirectionalLight } from "three";

import { daylight } from "../../lib/daylight.ts";
import type { Plan } from "../../lib/plan/model.ts";
import { sunAt, sunDirection } from "../../lib/sun.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { Ambient } from "./Ambient.tsx";
import { beforeFilm } from "./effects/before-film.ts";
import type { EntryRef } from "./entry.ts";
import { Roof } from "./Roof.tsx";
import { RoomLight } from "./RoomLight.tsx";
import { MAT, SKY } from "./stage-colors.ts";
import { useContextRestored } from "./use-context-restored.ts";

const ABOVE = beforeFilm(MAT);
const INSIDE = beforeFilm(SKY);
const SHADOW_PIXELS = 4096;
const SHADOW_MARGIN = 2;
const INDOOR_LIGHT = { color: "#ffffff", bounce: "#f1ede4", intensity: 2.3 };
const TABLE_LIGHT = { color: "#ffffff", bounce: "#b9c4ba", intensity: 2 };

type LightingProps = { sun: SunSettings | null; plan: Plan; size: number; walking: boolean; entry: EntryRef };

export function Lighting({ sun, plan, size, walking, entry }: LightingProps): ReactNode {
  return (
    <RoomLight>
      {sun ? <Sunlight sun={sun} plan={plan} size={size} /> : <EvenLight walking={walking} entry={entry} />}
    </RoomLight>
  );
}

function EvenLight({ walking, entry }: { walking: boolean; entry: EntryRef }): ReactNode {
  const view = useRef<Color>(null);
  const progress = (): number => (walking ? entry.current.progress : 0);
  useFrame(() => {
    view.current?.lerpColors(ABOVE, INSIDE, progress());
  });
  return (
    <>
      <color ref={view} attach="background" args={[ABOVE]} />
      <Ambient light={INDOOR_LIGHT} from={TABLE_LIGHT} progress={progress} corners={0.8} />
    </>
  );
}

function Sunlight({ sun, plan, size }: { sun: SunSettings; plan: Plan; size: number }): ReactNode {
  const position = sunAt(sun);
  const [x, y, z] = sunDirection(position, sun.facing);
  const light = daylight(position.altitude);
  const view = useMemo(() => beforeFilm(light.view), [light.view]);
  const reach = Math.hypot(plan.width, plan.depth) / 2 + SHADOW_MARGIN;
  const away = reach * 2;
  const far = away + size * 12;
  const texel = (reach * 2) / SHADOW_PIXELS;
  const lamp = useRef<DirectionalLight>(null);

  useLayoutEffect(() => redrawShadows(lamp.current));
  useContextRestored(() => redrawShadows(lamp.current));

  return (
    <>
      <color attach="background" args={[view]} />
      <fog attach="fog" args={[view, size * 6, size * 11]} />
      <Ambient light={light.sky} corners={light.sky.intensity * 0.3} />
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
