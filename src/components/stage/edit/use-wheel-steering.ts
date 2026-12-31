import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import { pushFurther } from "../../../lib/action-wheel.ts";
import type { Push } from "../../../lib/action-wheel.ts";
import { FAN_REACH, NOWHERE, spotToward } from "../../../lib/grouped-wheel.ts";
import type { Spot } from "../../../lib/grouped-wheel.ts";
import { isMouseHeld } from "../../held-mouse.ts";
import { useWheelInput } from "./use-wheel-input.ts";

type Aim = { push: Push; spot: Spot };
type Wheel = { wheel: RefObject<HTMLElement | null>; parts: number[]; isKept: boolean };
export type Steering = Aim & { staysOpen: boolean };

const CENTER: Push = { x: 0, y: 0 };
const AT_REST: Aim = { push: CENTER, spot: NOWHERE };
const SHORT_PRESS = 250;
const BEYOND_THE_WHEEL = FAN_REACH * 1.4;

export function useWheelSteering({ wheel, parts, isKept }: Wheel, onChoose: (spot: Spot) => void): Steering {
  const [shown, setShown] = useState(AT_REST);
  const [staysOpen, setStaysOpen] = useState(isKept);
  const aim = useRef(AT_REST);
  const openedAt = useRef(0);

  useEffect(() => {
    openedAt.current = performance.now();
  }, []);

  function isOnGroup(): boolean {
    const { option, part } = aim.current.spot;
    return option !== null && part === null && (parts[option] ?? 0) > 0;
  }

  function wasTapped(): boolean {
    return !staysOpen && aim.current.spot.option === null && performance.now() - openedAt.current < SHORT_PRESS;
  }

  function aimAt(push: Push): void {
    aim.current = { push, spot: spotToward(push, parts, aim.current.spot.option) };
    setShown(aim.current);
  }

  function chooseAimed(): void {
    if (!isOnGroup()) {
      onChoose(aim.current.spot);
    }
  }

  useWheelInput({
    onPush: (by) => aimAt(pushFurther(aim.current.push, by, FAN_REACH)),
    onPoint: (pointer) => {
      const push = staysOpen && !isMouseHeld() ? pushFrom(wheel.current, pointer) : null;
      if (push) {
        aimAt(push);
      }
      return push !== null;
    },
    onLetGo: () => {
      if (!staysOpen && (isOnGroup() || wasTapped())) {
        setStaysOpen(true);
      } else {
        chooseAimed();
      }
    },
    onChoose: chooseAimed,
    onCancel: () => onChoose(NOWHERE),
  });

  return { ...shown, staysOpen };
}

function pushFrom(wheel: HTMLElement | null, { x, y }: Push): Push | null {
  if (!wheel) {
    return null;
  }
  const { left, top, width, height } = wheel.getBoundingClientRect();
  const scale = wheel.offsetWidth / width;
  const push = { x: (x - left - width / 2) * scale, y: (y - top - height / 2) * scale };
  return Math.hypot(push.x, push.y) > BEYOND_THE_WHEEL ? CENTER : pushFurther(CENTER, push, FAN_REACH);
}
