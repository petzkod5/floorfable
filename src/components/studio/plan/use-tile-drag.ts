import { useRef } from "react";
import type { PointerEvent } from "react";

import { canArrange, isPlainPress } from "../../stage/plan/use-pointer-over.ts";

type Press = { x: number; y: number };
type TileDrag = Record<
  "onPointerDown" | "onPointerMove" | "onPointerLeave" | "onPointerUp",
  (event: PointerEvent) => void
>;

const DRAG_STARTS_AFTER = 5;

export function useTileDrag(onDrag: () => void): TileDrag {
  const press = useRef<Press | null>(null);

  function start(): void {
    press.current = null;
    onDrag();
  }

  return {
    onPointerDown: ({ nativeEvent: event, currentTarget }) => {
      if (canArrange(event) && isPlainPress(event)) {
        currentTarget.releasePointerCapture(event.pointerId);
        press.current = { x: event.clientX, y: event.clientY };
      }
    },
    onPointerMove: ({ clientX, clientY }) => {
      const { current: from } = press;
      if (from && Math.hypot(clientX - from.x, clientY - from.y) > DRAG_STARTS_AFTER) {
        start();
      }
    },
    onPointerLeave: () => {
      if (press.current) {
        start();
      }
    },
    onPointerUp: () => {
      press.current = null;
    },
  };
}
