import { useEffect, useEffectEvent, useLayoutEffect, useMemo } from "react";
import type { ReactNode } from "react";

import { largestRoom } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import { placeInRoom } from "../../../lib/house/place-in-room.ts";
import { groundsOf, walk } from "../../../lib/house/walk-house.ts";
import { itemAt } from "../../../lib/item-at.ts";
import type { PoseStore } from "../pose-store.ts";
import type { SceneProps } from "../scene-props.ts";
import { useStride } from "../use-stride.ts";
import { useWalkKeys } from "../use-walk-keys.ts";

type StandInProps = { scene: SceneProps; poses: PoseStore };

export function StandIn({ scene, poses }: StandInProps): ReactNode {
  const { house, shown, destination, held, entry, onReachFloor, onLeaveWalk } = scene;
  const { pieces, models } = scene.furniture;
  const level = shown ?? house.ground;
  const floor = house.levels.indexOf(level);
  const grounds = useMemo(() => groundsOf(house, models ? pieces : []), [house, pieces, models]);
  const takeStride = useStride(held);
  useWalkKeys(held, entry, onLeaveWalk);

  const goTo = useEffectEvent((room: number | null) => {
    const corners = room === null ? undefined : level.placed.rooms[room];
    const place = corners && placeInRoom(groundsOf(house, pieces), level, corners);
    if (place) {
      poses.moveTo(house, { ...place.at, y: level.base, heading: place.heading, floor });
    }
  });
  const settle = useEffectEvent((on: Level, shared: PoseStore) => {
    const pose = shared.placeIn(house);
    if (pose?.floor === floor) {
      shared.moveTo(house, pose);
    } else {
      goTo(largestRoom(on));
    }
  });
  const followStairs = useEffectEvent(() => {
    const pose = poses.get();
    if (pose && pose.floor !== floor) {
      onReachFloor(itemAt(house.levels, pose.floor));
    }
  });
  useFrames((seconds) => {
    const pose = poses.placeIn(house);
    if (pose) {
      const { move, turn, isMoving } = takeStride(pose.heading, seconds);
      if (isMoving) {
        poses.moveTo(house, { ...pose, ...walk(pose, move, grounds, level), heading: pose.heading + turn });
      }
    }
  });

  useLayoutEffect(() => settle(level, poses), [level, poses]);
  useLayoutEffect(() => {
    if (destination) {
      goTo(destination.room);
    }
  }, [destination]);
  useEffect(() => poses.subscribe(() => followStairs()), [poses]);

  return null;
}

function useFrames(draw: (seconds: number) => void): void {
  const drawNow = useEffectEvent(draw);

  useEffect(() => {
    let last = performance.now();
    let request = requestAnimationFrame(function next(now) {
      drawNow((now - last) / 1000);
      last = now;
      request = requestAnimationFrame(next);
    });
    return () => cancelAnimationFrame(request);
  }, []);
}
