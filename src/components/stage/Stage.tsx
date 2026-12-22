"use client";

import { Canvas } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactNode } from "react";

import type { Plan } from "../../lib/plan/model.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { Effects } from "./effects/Effects.tsx";
import { onTheGround } from "./entry.ts";
import { Ground } from "./Ground.tsx";
import { HomeModel } from "./HomeModel.tsx";
import { Lighting } from "./Lighting.tsx";
import { Overview } from "./Overview.tsx";
import { RedrawAfterLoss } from "./RedrawAfterLoss.tsx";
import { RoomLabels } from "./RoomLabels.tsx";
import { TouchPad } from "./TouchPad.tsx";
import type { ViewMode } from "./view-mode.ts";
import type { WalkAction } from "./walk-actions.ts";
import { Walker } from "./Walker.tsx";

type StageProps = { plan: Plan; mode: ViewMode; units: Units; sun: SunSettings | null; onLeaveWalk: () => void };

const SMALLEST_STAGE = 4;

export function Stage({ plan, mode, units, sun, onLeaveWalk }: StageProps): ReactNode {
  const size = Math.max(plan.width, plan.depth, SMALLEST_STAGE);
  const walking = mode === "walk";
  const held = useRef(new Set<WalkAction>());
  const labels = useRef<HTMLDivElement>(null);
  const entry = useRef(onTheGround());

  return (
    <>
      <Canvas
        flat
        gl={{ antialias: false }}
        shadows="percentage"
        dpr={[1, 2]}
        frameloop="demand"
        camera={{ fov: 40, near: 0.05, far: size * 12 }}
      >
        <Lighting sun={sun} plan={plan} size={size} walking={walking} entry={entry} />
        <Ground plan={plan} size={size} units={units} arrowFacing={sun && !walking ? sun.facing : null} />
        <HomeModel plan={plan} walking={walking} entry={entry} />
        {walking ? (
          <Walker plan={plan} held={held} entry={entry} onLeave={onLeaveWalk} />
        ) : (
          <Overview plan={plan} size={size} labels={labels} />
        )}
        <Effects walking={walking} reach={Math.hypot(plan.width, plan.depth) / 2 + size * 0.15} />
        <RedrawAfterLoss />
      </Canvas>
      {walking ? <TouchPad held={held} entry={entry} /> : <RoomLabels ref={labels} rooms={plan.rooms} units={units} />}
    </>
  );
}
