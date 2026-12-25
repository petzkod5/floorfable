import { invalidate, useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import type { ReactNode } from "react";

import { darknessOutside } from "../../../lib/daylight.ts";
import type { Level } from "../../../lib/house/level.ts";
import { isUnderRoof } from "../../../lib/plan/roof.ts";
import { sightBlocks } from "../../../lib/plan/sight.ts";
import { sunAt } from "../../../lib/sun.ts";
import type { SunSettings } from "../../../lib/sun.ts";
import { useQuality } from "../../quality/use-quality.ts";
import { asWebGpu } from "../create-renderer.ts";
import type { LiftRef } from "../lift.ts";
import type { MotionRef } from "../motion.ts";
import { isDrawnPlainly } from "../pace-in-use.ts";
import type { RoomInFloor } from "./room-in-floor.ts";
import { WallMirroring } from "./wall-mirroring.ts";

type WallReflectionsProps = {
  level: Level;
  sun: SunSettings | null;
  floors: RoomInFloor;
  lift: LiftRef;
  motion: MotionRef;
};

const BEFORE_FLOORS = 0.4;
const AFTER_FLOORS = 0.6;

export function WallReflections({ level, sun, floors, lift, motion }: WallReflectionsProps): ReactNode {
  const isHigh = useQuality() === "high";
  return isHigh && <ReflectedWall level={level} sun={sun} floors={floors} lift={lift} motion={motion} />;
}

function ReflectedWall({ level, sun, floors, lift, motion }: WallReflectionsProps): ReactNode {
  const mirroring = useMemo(() => new WallMirroring(floors), [floors]);
  const blocks = useMemo(() => sightBlocks(level.placed), [level.placed]);
  const darkness = sun ? darknessOutside(sunAt(sun).altitude) : 0;

  useLayoutEffect(() => {
    invalidate();
    return () => {
      mirroring.dispose();
      invalidate();
    };
  }, [mirroring]);
  useFrame(() => mirroring.hide(), BEFORE_FLOORS);
  useFrame(({ gl, scene, camera }, delta) => {
    if (isDrawnPlainly(motion)) {
      return;
    }
    const isIndoors = isUnderRoof(camera.position, level.cover);
    const { isSettled } = mirroring.update(
      { renderer: asWebGpu(gl), scene, camera },
      {
        storey: { blocks, height: level.base + lift.current.height },
        darkness: isIndoors ? darkness : 0,
        delta,
        isMoving: motion.current.isMoving,
      },
    );
    if (!isSettled) {
      invalidate();
    }
  }, AFTER_FLOORS);
  return null;
}
