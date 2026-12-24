import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import { centroidOf } from "../../../lib/plan/geometry.ts";
import type { Room } from "../../../lib/plan/model.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import { aimMarks, aimNames } from "./aim-compass.ts";

export type OtherRoom = { index: number; room: Room };
type CompassOptions = { poses: PoseStore; bearings: number[]; rooms: OtherRoom[]; facing: number; units: Units };
type Compass = { strip: RefObject<HTMLDivElement | null>; list: RefObject<HTMLDivElement | null> };

export function useCompass({ poses, bearings, rooms, facing, units }: CompassOptions): Compass {
  const strip = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const marks = elementsIn(strip).map((element, order) => ({ element, bearing: itemAt(bearings, order) }));
    const names = elementsIn(list).map((element, order) => {
      const { index, room } = itemAt(rooms, order);
      return { element, room: index, middle: centroidOf(room.corners) };
    });
    const follow = (): void => {
      const pose = poses.get();
      if (pose) {
        const width = strip.current?.clientWidth ?? 0;
        aimMarks(marks, pose, { facing, width });
        aimNames(names, pose, { units, width });
      }
    };

    follow();
    const stopFollowing = poses.subscribe(follow);
    globalThis.addEventListener("resize", follow);
    return () => {
      stopFollowing();
      globalThis.removeEventListener("resize", follow);
    };
  }, [poses, bearings, rooms, facing, units]);

  return { strip, list };
}

function elementsIn({ current }: RefObject<HTMLDivElement | null>): HTMLElement[] {
  return [...(current?.children ?? [])].filter((element) => element instanceof HTMLElement);
}
