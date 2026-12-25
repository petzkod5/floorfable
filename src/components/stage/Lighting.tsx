import { useLayoutEffect } from "react";
import type { ReactNode } from "react";

import { daylight, lampsAt } from "../../lib/daylight.ts";
import type { Plan } from "../../lib/plan/model.ts";
import { sunAt, sunDirection } from "../../lib/sun.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { Ambient } from "./Ambient.tsx";
import { Backdrop } from "./Backdrop.tsx";
import type { EntryRef } from "./entry.ts";
import { lampLight } from "./lamps.ts";
import type { LiftRef } from "./lift.ts";
import type { RiseRef } from "./rise.ts";
import { RoomLight } from "./RoomLight.tsx";
import { RealSky } from "./sky/RealSky.tsx";
import type { Fade } from "./sky/sky.ts";
import { useRealSky } from "./sky/use-real-sky.ts";
import { SKY } from "./stage-colors.ts";
import { SunLamp } from "./SunLamp.tsx";

const OUT_OF_SIGHT: Fade = [1e6, 2e6];
const INDOOR_LIGHT = { color: "#ffffff", bounce: "#f1ede4", intensity: 2.3 };
const TABLE_LIGHT = { color: "#ffffff", bounce: "#b9c4ba", intensity: 2.3 };

type SunlightProps = {
  sun: SunSettings;
  plan: Plan;
  reach: number;
  size: number;
  walking: boolean;
  entry: EntryRef;
  rise: RiseRef;
  lift: LiftRef;
};
type LightingProps = Omit<SunlightProps, "sun"> & { sun: SunSettings | null };

export function Lighting({ sun, plan, reach, size, walking, entry, rise, lift }: LightingProps): ReactNode {
  useLayoutEffect(() => {
    lampLight.value = sun ? lampsAt(sunAt(sun).altitude) : 0;
  });
  return (
    <RoomLight>
      {sun ? (
        <Sunlight
          sun={sun}
          plan={plan}
          reach={reach}
          size={size}
          walking={walking}
          entry={entry}
          rise={rise}
          lift={lift}
        />
      ) : (
        <EvenLight size={size} walking={walking} entry={entry} />
      )}
    </RoomLight>
  );
}

function EvenLight({ size, walking, entry }: Pick<LightingProps, "size" | "walking" | "entry">): ReactNode {
  const progress = (): number => (walking ? entry.current.progress : 0);
  return (
    <>
      <Backdrop
        outdoors={SKY}
        fade={outOfReach(size)}
        fadeOutdoors={[size, size * 6]}
        walking={walking}
        entry={entry}
      />
      <Ambient light={INDOOR_LIGHT} from={TABLE_LIGHT} progress={progress} corners={0.8} />
    </>
  );
}

function Sunlight({ sun, plan, reach, size, walking, entry, rise, lift }: SunlightProps): ReactNode {
  const position = sunAt(sun);
  const light = daylight(position.altitude);
  const real = useRealSky(position.altitude);
  const outside = real.light?.light ?? light;
  const fade = outOfReach(size);
  const progress = (): number => (walking ? entry.current.progress : 0);

  return (
    <>
      <Backdrop outdoors={light.view} fade={real.sky ? OUT_OF_SIGHT : fade} walking={walking} entry={entry} />
      {real.sky && real.light && (
        <RealSky
          sky={real.sky}
          light={real.light}
          position={position}
          facing={sun.facing}
          fade={fade}
          shown={() => real.arrival() * progress()}
          lift={lift}
        />
      )}
      <Ambient light={outside.sky} from={light.sky} progress={real.arrival} corners={light.sky.intensity * 0.3} />
      <SunLamp
        plan={plan}
        reach={reach}
        size={size}
        direction={sunDirection(position, sun.facing)}
        light={outside.sun}
        from={light.sun}
        progress={real.arrival}
        rise={rise}
        lift={lift}
      />
    </>
  );
}

function outOfReach(size: number): Fade {
  return [size * 6, size * 11];
}
