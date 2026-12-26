import { useMemo } from "react";
import type { ReactNode } from "react";

import type { House } from "../../../lib/house/house.ts";
import type { Level, LevelShape } from "../../../lib/house/level.ts";
import { stepFaces } from "../../../lib/house/ramps.ts";
import { liningOf, railsOf } from "../../../lib/house/shell.ts";
import type { HouseStair } from "../../../lib/house/stairs.ts";
import { WALL_HEIGHT } from "../../../lib/plan/walls.ts";
import type { SurfaceMaterials } from "../surface-materials.ts";
import { STEPS } from "../use-surfaces.ts";
import { Faces } from "./Faces.tsx";
import { PaintedStairs } from "./PaintedStairs.tsx";

type StairFlightsProps = { house: House; level: Level; surfaces: SurfaceMaterials };

export function StairFlights({ house: { stairs }, level, surfaces }: StairFlightsProps): ReactNode {
  const { placed, cover, holes, base } = level;
  const { steps, edges } = useMemo(
    () => shapesOf(stairs, { placed, cover, holes, base }),
    [stairs, placed, cover, holes, base],
  );
  const closed = stairs.filter(({ top, isOpen }) => !isOpen && top === base);
  return (
    <>
      <Faces faces={steps} material={surfaces.floor(STEPS)} />
      <Faces faces={edges} material={surfaces.trim} />
      <PaintedStairs stairs={closed} height={base} />
    </>
  );
}

function shapesOf(stairs: HouseStair[], level: LevelShape): Record<"steps" | "edges", ReturnType<typeof stepFaces>> {
  const leading = stairs.filter(({ bottom, isOpen, top }) => bottom === level.base && (isOpen || top !== level.base));
  return {
    steps: leading.flatMap(({ ramps, isOpen }) => stepFaces(ramps, isOpen ? Infinity : level.base + WALL_HEIGHT)),
    edges: [...liningOf(level), ...railsOf(level, stairs)],
  };
}
