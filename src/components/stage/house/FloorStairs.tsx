import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { ReactNode } from "react";
import type { Group } from "three";

import type { House } from "../../../lib/house/house.ts";
import type { Level } from "../../../lib/house/level.ts";
import { stepFaces } from "../../../lib/house/ramps.ts";
import { drawnHeight, lowestRise } from "../../../lib/plan/rise.ts";
import { WALL_HEIGHT } from "../../../lib/plan/walls.ts";
import type { RiseRef } from "../rise.ts";
import type { SurfaceMaterials } from "../surface-materials.ts";
import { STEPS } from "../use-surfaces.ts";
import { Faces } from "./Faces.tsx";
import { PaintedStairs } from "./PaintedStairs.tsx";

type FloorStairsProps = { house: House; level: Level; surfaces: SurfaceMaterials; rise: RiseRef };

export function FloorStairs({ house, level, surfaces, rise }: FloorStairsProps): ReactNode {
  const steps = useRef<Group>(null);
  const { stairs } = house;
  const leadingUp = useMemo(
    () =>
      stairs
        .filter(({ bottom }) => bottom === level.base)
        .flatMap(({ ramps }) => stepFaces(ramps, level.base + WALL_HEIGHT)),
    [stairs, level],
  );
  const leadingDown = useMemo(
    () => stairs.filter(({ top, startsOutside }) => top === level.base && !startsOutside),
    [stairs, level],
  );
  useFrame(() => {
    steps.current?.scale.setY(drawnHeight(lowestRise(rise.current.seconds)));
  });
  return (
    <>
      <PaintedStairs stairs={leadingDown} height={0} />
      <group ref={steps}>
        <group position-y={-level.base}>
          <Faces faces={leadingUp} material={surfaces.floor(STEPS)} />
        </group>
      </group>
    </>
  );
}
