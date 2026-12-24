import { useEffect, useEffectEvent, useRef } from "react";
import type { RefObject } from "react";

import { farEndOf } from "../../../lib/house/climbs.ts";
import type { Climb } from "../../../lib/house/climbs.ts";
import type { House } from "../../../lib/house/house.ts";
import type { Level } from "../../../lib/house/level.ts";
import { placeNear } from "../../../lib/house/place-near.ts";
import { walk } from "../../../lib/house/walk-house.ts";
import type { Grounds } from "../../../lib/house/walk-house.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { PoseStore } from "../pose-store.ts";
import { spotUnder } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";

type Steering = {
  poses: PoseStore;
  house: House;
  level: Level;
  grounds: Grounds;
  climbs: Climb[];
  scale: PlanScale;
  onChangeFloor: (floor: number) => void;
};
type Drag = { onMove: (steering: Steering, goal: Spot) => void };
type Press = { x: number; y: number; onTap: () => void; startDrag: () => Drag };
type Held = { pointer: number; press: Press | null; drag: Drag | null };

const LONGEST_TAP = 5;
const LOOKING_UP = 0;

export function useSteering(board: RefObject<HTMLElement | null>, steering: Steering): void {
  const held = useRef<Held | null>(null);

  const press = useEffectEvent((event: PointerEvent) => {
    const { current } = board;
    if (!current || held.current || !isPlainPress(event) || event.target === current) {
      return;
    }
    current.setPointerCapture(event.pointerId);
    const spot = spotUnder(current, steering.scale, event);
    held.current = { pointer: event.pointerId, ...grab(steering, spot, event) };
  });
  const move = useEffectEvent((event: PointerEvent) => {
    const { current } = board;
    const now = held.current;
    if (!current || now?.pointer !== event.pointerId) {
      return;
    }
    if (event.buttons === 0) {
      held.current = null;
      current.releasePointerCapture(event.pointerId);
      return;
    }
    if (now.press && Math.hypot(event.clientX - now.press.x, event.clientY - now.press.y) > LONGEST_TAP) {
      now.drag = now.press.startDrag();
      now.press = null;
    }
    now.drag?.onMove(steering, spotUnder(current, steering.scale, event));
  });
  const letGo = useEffectEvent((event: PointerEvent) => {
    if (held.current?.pointer === event.pointerId) {
      const { press: tapped } = held.current;
      held.current = null;
      if (event.type === "pointerup") {
        tapped?.onTap();
      }
    }
  });

  useEffect(() => {
    const { current } = board;
    const listeners = new AbortController();
    const { signal } = listeners;
    current?.addEventListener("pointerdown", (event) => press(event), { signal });
    current?.addEventListener("pointermove", (event) => move(event), { signal });
    current?.addEventListener("pointerup", (event) => letGo(event), { signal });
    current?.addEventListener("lostpointercapture", (event) => letGo(event), { signal });
    return () => listeners.abort();
  }, [board]);
}

function isPlainPress({ button, ctrlKey }: PointerEvent): boolean {
  return button === 0 && !ctrlKey;
}

function grab(steering: Steering, spot: Spot, { target, clientX: x, clientY: y }: PointerEvent): Omit<Held, "pointer"> {
  const part = target instanceof Element ? target.closest<HTMLElement | SVGElement>("[data-grab], [data-climb]") : null;
  const { grab: handle, climb: index } = part?.dataset ?? {};
  const climb = steering.climbs[Number(index)];
  if (climb) {
    const press = { x, y, onTap: () => takeStairs(steering, climb), startDrag: () => standOn(steering, spot) };
    return { press, drag: null };
  }
  if (handle === "turn") {
    return { press: null, drag: turnFrom(steering, spot) };
  }
  return { press: null, drag: handle === "person" ? walkFrom(steering, spot) : standOn(steering, spot) };
}

function standOn(steering: Steering, spot: Spot): Drag {
  const { poses, house, level, grounds } = steering;
  const place = placeNear(spot, level, grounds);
  if (place) {
    const heading = poses.get()?.heading ?? LOOKING_UP;
    poses.moveTo(house, { ...place, heading, floor: house.levels.indexOf(level) });
  }
  return { onMove: walkTo };
}

function walkFrom(steering: Steering, spot: Spot): Drag {
  const { x, z } = steering.poses.get() ?? spot;
  return { onMove: (now, goal) => walkTo(now, { x: goal.x + x - spot.x, z: goal.z + z - spot.z }) };
}

function turnFrom({ poses }: Steering, spot: Spot): Drag {
  const headingTo = (goal: Spot): number => {
    const { x, z } = poses.get() ?? spot;
    return Math.atan2(x - goal.x, z - goal.z);
  };
  const ahead = (poses.get()?.heading ?? LOOKING_UP) - headingTo(spot);
  return {
    onMove: ({ house }, goal) => {
      const pose = poses.get();
      if (pose) {
        poses.moveTo(house, { ...pose, heading: headingTo(goal) + ahead });
      }
    },
  };
}

function walkTo({ poses, house, level, grounds }: Steering, goal: Spot): void {
  const pose = poses.get();
  if (pose && house.levels[pose.floor] === level) {
    const { x, y, z } = walk(pose, { x: goal.x - pose.x, z: goal.z - pose.z }, grounds, level);
    poses.moveTo(house, { ...pose, x, y, z });
  }
}

function takeStairs({ poses, house, grounds, onChangeFloor }: Steering, climb: Climb): void {
  if (!climb.to) {
    return;
  }
  const floor = house.levels.indexOf(climb.to);
  const { at, heading } = farEndOf(climb);
  const place = placeNear(at, climb.to, grounds);
  if (place) {
    poses.moveTo(house, { ...place, heading, floor });
  } else {
    onChangeFloor(floor);
  }
}
