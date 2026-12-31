import { useRef } from "react";
import type { ReactNode } from "react";
import type { Group } from "three";

import { EarlyShaders } from "./early-shaders/EarlyShaders.tsx";
import { SurfaceMark } from "./edit/SurfaceMark.tsx";
import { Effects } from "./effects/Effects.tsx";
import { FrameGuard } from "./FrameGuard.tsx";
import { HomeOnGround } from "./house/HomeOnGround.tsx";
import { IndoorLight } from "./indoor-light/IndoorLight.tsx";
import { Lighting } from "./Lighting.tsx";
import { MotionWatch } from "./MotionWatch.tsx";
import { notRisen } from "./rise.ts";
import { RiseClock } from "./RiseClock.tsx";
import type { SceneProps } from "./scene-props.ts";
import { Viewer } from "./Viewer.tsx";

export function Scene({ scene }: { scene: SceneProps }): ReactNode {
  const { house, shown, size, walking, isPaused, sun, entry, editing, mark } = scene;
  const rise = useRef(notRisen());
  const motion = useRef({ isMoving: false });
  const lift = useRef({ height: 0 });
  const home = useRef<Group>(null);
  const isWhole = walking || shown === null;
  const { plan } = isWhole ? house.ground : shown;
  const reach = isWhole
    ? Math.hypot(house.width / 2, house.depth / 2, house.height)
    : Math.hypot(plan.width, plan.depth) / 2;
  return (
    <>
      <FrameGuard />
      <RiseClock plan={plan} rise={rise} isStill={isWhole || isPaused} />
      <Lighting
        sun={sun}
        plan={plan}
        reach={reach}
        size={size}
        walking={walking}
        entry={entry}
        rise={rise}
        lift={lift}
      />
      <HomeOnGround scene={scene} rise={rise} lift={lift} motion={motion} home={home} />
      <IndoorLight scene={scene} home={home} />
      <Viewer scene={scene} rise={rise} lift={lift} />
      {mark && <SurfaceMark edges={mark.edges} walking={walking} lift={lift} />}
      <EarlyShaders walking={walking} library={scene.furniture.library} />
      <MotionWatch motion={motion} rise={rise} />
      <Effects
        motion={motion}
        rise={rise}
        entry={entry}
        walking={walking}
        isPainting={Boolean(editing?.editor.paint)}
        reach={reach}
      />
    </>
  );
}
