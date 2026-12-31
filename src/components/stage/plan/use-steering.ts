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
import { rememberDeed } from "../../used-hints.ts";
import type { Deed } from "../../used-hints.ts";
import type { PoseStore } from "../pose-store.ts";
import type { PieceDrag } from "./drag-piece.ts";
import { roomToLay } from "./laying.ts";
import type { Laying } from "./laying.ts";
import { spotUnder } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";
import { partUnder, piecesUnder } from "./shapes.ts";
import type { Grasp, Hand } from "./use-hand.ts";
import { canArrange, isPlainPress } from "./use-pointer-over.ts";

export type Steering = {
  poses: PoseStore;
  house: House;
  level: Level;
  grounds: Grounds;
  climbs: Climb[];
  scale: PlanScale;
  hand: Hand;
  laying: Laying | null;
  onChangeFloor: (floor: number) => void;
};
type Drag = {
  deed: Deed;
  onMove: (steering: Steering, goal: Spot, event: PointerEvent) => void;
  onEnd?: (isDropped: boolean) => void;
};
type Reach = { onTap?: (now: Steering) => void; startDrag: (now: Steering) => Drag | null };
type Press = Reach & { x: number; y: number };
type Held = { pointer: number; press: Press | null; drag: Drag | null };

const LONGEST_TAP = 5;
const LOOKING_UP = 0;

export function useSteering(board: RefObject<HTMLElement | null>, steering: Steering): void {
  const held = useRef<Held | null>(null);

  const press = useEffectEvent((event: PointerEvent) => {
    const { current } = board;
    if (!current || held.current || !isPlainPress(event) || isForFurniture(event, steering.hand)) {
      return;
    }
    if (event.target === current) {
      steering.hand.letGo();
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
      now.drag?.onEnd?.(false);
      return;
    }
    if (now.press && Math.hypot(event.clientX - now.press.x, event.clientY - now.press.y) > LONGEST_TAP) {
      now.drag = now.press.startDrag(steering);
      now.press = null;
    }
    if (now.drag) {
      now.drag.onMove(steering, spotUnder(current, steering.scale, event), event);
      rememberDeed(now.drag.deed);
    }
  });
  const letGo = useEffectEvent((event: PointerEvent) => {
    if (held.current?.pointer === event.pointerId) {
      const { press: tapped, drag } = held.current;
      const isDropped = event.type === "pointerup";
      held.current = null;
      if (isDropped) {
        tapped?.onTap?.(steering);
      }
      drag?.onEnd?.(isDropped);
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

function isForFurniture(event: PointerEvent, { isAdding }: Hand): boolean {
  const { target } = event;
  const isOnTools = target instanceof Element && target.closest(".plan-tools, .product-note, .cabinet-note") !== null;
  return isOnTools || (isAdding && canArrange(event));
}

function grab(steering: Steering, spot: Spot, event: PointerEvent): Omit<Held, "pointer"> {
  const { clientX: x, clientY: y } = event;
  const { grab: handle, climb: index } = partUnder(event);
  const reach = handle === undefined ? reachForFloor(steering, spot) : null;
  const wanted = reach ?? reachForFurniture(steering, spot, event);
  if (wanted) {
    return { press: { x, y, ...wanted }, drag: null };
  }
  const climb = steering.climbs[Number(index)];
  if (climb) {
    const press = { x, y, onTap: () => takeStairs(steering, climb), startDrag: (now: Steering) => standOn(now, spot) };
    return { press, drag: null };
  }
  if (handle === "turn") {
    return { press: null, drag: turnFrom(steering, spot) };
  }
  return { press: null, drag: handle === "person" ? walkFrom(steering, spot) : standOn(steering, spot) };
}

function reachForFloor({ laying }: Steering, spot: Spot): Reach | null {
  return (
    laying && {
      onTap: (now) => {
        const room = roomToLay(now.level, spot);
        if (room !== null) {
          now.laying?.onLay(room);
        }
      },
      startDrag: () => null,
    }
  );
}

function reachForFurniture(steering: Steering, spot: Spot, event: PointerEvent): Reach | null {
  const { piece, reachFor } = steering.hand;
  const part = partUnder(event);
  const grasp = canArrange(event) ? reachFor({ part, under: piecesUnder(event) }) : null;
  if (grasp) {
    const { below } = grasp;
    return {
      onTap: ({ hand }) => (below === null ? undefined : hand.choose(below)),
      startDrag: ({ hand }) => carry(hand.drag(grasp, spot), grasp),
    };
  }
  const isFloor = part["grab"] === undefined && part["climb"] === undefined;
  return piece && isFloor
    ? {
        onTap: ({ hand }) => hand.letGo(),
        startDrag: (now) => {
          now.hand.letGo();
          return standOn(now, spot);
        },
      }
    : null;
}

function carry(drag: PieceDrag | null, { grip }: Grasp): Drag | null {
  const deed = grip === "body" ? "drag" : "turn";
  return drag && { deed, onMove: (_, goal, { altKey }) => drag.onMove(goal, altKey), onEnd: drag.onEnd };
}

function standOn(steering: Steering, spot: Spot): Drag {
  const { poses, house, level, grounds } = steering;
  const place = placeNear(spot, level, grounds);
  if (place) {
    const heading = poses.get()?.heading ?? LOOKING_UP;
    poses.moveTo(house, { ...place, heading, floor: house.levels.indexOf(level) });
  }
  return { deed: "drag", onMove: walkTo };
}

function walkFrom(steering: Steering, spot: Spot): Drag {
  const { x, z } = steering.poses.get() ?? spot;
  return { deed: "drag", onMove: (now, goal) => walkTo(now, { x: goal.x + x - spot.x, z: goal.z + z - spot.z }) };
}

function turnFrom({ poses }: Steering, spot: Spot): Drag {
  const headingTo = (goal: Spot): number => {
    const { x, z } = poses.get() ?? spot;
    return Math.atan2(x - goal.x, z - goal.z);
  };
  const ahead = (poses.get()?.heading ?? LOOKING_UP) - headingTo(spot);
  return {
    deed: "turn",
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

export function takeStairs({ poses, house, grounds, onChangeFloor }: Steering, climb: Climb): void {
  if (!climb.to) {
    return;
  }
  rememberDeed("take-stairs");
  const floor = house.levels.indexOf(climb.to);
  const { at, heading } = farEndOf(climb);
  const place = placeNear(at, climb.to, grounds);
  if (place) {
    poses.moveTo(house, { ...place, heading, floor });
  } else {
    onChangeFloor(floor);
  }
}
