import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

import type { Area, Size } from "./plan-scale.ts";

type RoomForPlan = { board: Size; view: Area };
type Element = RefObject<HTMLElement | null>;

export function useRoomForPlan(board: Element, view: Element): RoomForPlan | null {
  const [room, setRoom] = useState<RoomForPlan | null>(null);

  useLayoutEffect(() => {
    const whole = board.current;
    const frame = view.current;
    if (!whole || !frame) {
      return;
    }
    const measure = (): void => {
      if (whole.offsetWidth > 0 && frame.offsetWidth > 0) {
        const at = { x: frame.offsetLeft - whole.offsetLeft, y: frame.offsetTop - whole.offsetTop };
        setRoom({ board: sizeOf(whole), view: { ...at, ...sizeOf(frame) } });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(whole);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [board, view]);

  return room;
}

function sizeOf({ offsetWidth, offsetHeight }: HTMLElement): Size {
  return { width: offsetWidth, height: offsetHeight };
}
