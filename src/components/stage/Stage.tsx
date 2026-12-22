"use client";

import { Canvas } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactNode } from "react";

import type { Plan } from "../../lib/plan/model.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { onTheGround } from "./entry.ts";
import { HomeModel } from "./HomeModel.tsx";
import { Lighting } from "./Lighting.tsx";
import { Mat } from "./Mat.tsx";
import { NorthArrow } from "./NorthArrow.tsx";
import { Overview } from "./Overview.tsx";
import { RedrawAfterLoss } from "./RedrawAfterLoss.tsx";
import { RoomLabels } from "./RoomLabels.tsx";
import { TouchPad } from "./TouchPad.tsx";
import type { ViewMode } from "./view-mode.ts";
import type { WalkAction } from "./walk-actions.ts";
import { Walker } from "./Walker.tsx";

type StageProps = { plan: Plan; mode: ViewMode; units: Units; sun: SunSettings | null; onLeaveWalk: () => void };

const SMALLEST_STAGE = 4;
const METERS_PER_YARD = 0.9144;

export function Stage({ plan, mode, units, sun, onLeaveWalk }: StageProps): ReactNode {
  const size = Math.max(plan.width, plan.depth, SMALLEST_STAGE);
  const walking = mode === "walk";
  const held = useRef(new Set<WalkAction>());
  const labels = useRef<HTMLDivElement>(null);
  const entry = useRef(onTheGround());

  return (
    <>
      <Canvas shadows="percentage" dpr={[1, 2]} frameloop="demand" camera={{ fov: 40, near: 0.05, far: size * 12 }}>
        <Lighting sun={sun} plan={plan} size={size} walking={walking} entry={entry} />
        <Mat size={size} cell={units === "ft" ? METERS_PER_YARD : 1} />
        {sun && !walking && <NorthArrow plan={plan} facing={sun.facing} />}
        <HomeModel plan={plan} walking={walking} entry={entry} />
        {walking ? (
          <Walker plan={plan} held={held} entry={entry} onLeave={onLeaveWalk} />
        ) : (
          <Overview plan={plan} size={size} labels={labels} />
        )}
        <RedrawAfterLoss />
      </Canvas>
      {walking ? <TouchPad held={held} entry={entry} /> : <RoomLabels ref={labels} rooms={plan.rooms} units={units} />}
    </>
  );
}
