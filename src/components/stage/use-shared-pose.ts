import { invalidate, useFrame } from "@react-three/fiber";
import { useEffectEvent, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import { itemAt } from "../../lib/item-at.ts";
import type { Point } from "../../lib/plan/path.ts";
import type { EntryRef } from "./entry.ts";
import type { Look } from "./look.ts";
import { isSamePose } from "./pose-store.ts";
import type { Pose, PoseStore } from "./pose-store.ts";

type Walking = {
  house: House;
  at: RefObject<Point>;
  look: RefObject<Look>;
  level: RefObject<Level>;
  entry: EntryRef;
  onMoveTo: (level: Level) => void;
  standNear: (level: Level, at: Point) => Point;
};

const JUST_AFTER_WALKER = -0.9;

export function useSharedPose(poses: PoseStore | undefined, walking: Walking): RefObject<Point | null> {
  const { house, at, look, level, entry, onMoveTo, standNear } = walking;
  const takenUp = useRef<Point>(null);

  const poseNow = (): Pose => ({
    ...at.current,
    heading: look.current.heading,
    floor: house.levels.indexOf(level.current),
  });

  const follow = useEffectEvent((pose: Pose) => {
    if (isSamePose(pose, poseNow())) {
      return;
    }
    const { x, y, z, heading, floor } = pose;
    at.current = { x, y, z };
    look.current.heading = heading;
    const wanted = itemAt(house.levels, floor);
    if (wanted !== level.current) {
      onMoveTo(wanted);
    }
    invalidate();
  });

  const takeUp = useEffectEvent((shared: PoseStore) => {
    const kept = shared.placeIn(house);
    if (kept) {
      follow(kept);
      at.current = standNear(level.current, at.current);
      takenUp.current = at.current;
      entry.current.skip = true;
    }
  });

  useLayoutEffect(() => {
    if (!poses) {
      return;
    }
    takeUp(poses);
    return poses.subscribe(() => {
      const pose = poses.get();
      if (pose) {
        follow(pose);
      }
    });
  }, [poses]);

  useFrame(() => {
    if (entry.current.progress === 1) {
      poses?.moveTo(house, poseNow());
    }
  }, JUST_AFTER_WALKER);

  return takenUp;
}
