import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";

import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { spotUnder } from "../plan/plan-scale.ts";
import type { PlanScale } from "../plan/plan-scale.ts";
import { isPlainPress } from "../plan/use-pointer-over.ts";
import { draftFrom, roomUnder } from "./draft-from.ts";
import type { Draft, Drawing } from "./drawing.ts";

type StrokeOptions = { board: RefObject<HTMLElement | null>; scale: PlanScale | null; drawing: Drawing; units: Units };
type Handler = (event: ReactPointerEvent) => void;
type StrokeControl = Record<"handleDown" | "handleMove" | "handleUp" | "handleLeave" | "handleCancel", Handler> & {
  draft: Draft | null;
};
type Press = { start: Spot; x: number; y: number; isDrag: boolean };

const LONGEST_TAP = 5;

export function useStroke({ board, scale, drawing, units }: StrokeOptions): StrokeControl {
  const press = useRef<Press | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const { tool, sketch } = drawing;
  const isAtOnce = tool !== "choose" && tool !== "room" && tool !== "divide";

  function spotAt({ nativeEvent }: ReactPointerEvent): Spot | null {
    return board.current && scale && spotUnder(board.current, scale, nativeEvent);
  }

  function draftAt(event: ReactPointerEvent): Draft | null {
    const now = spotAt(event);
    const start = press.current?.start ?? now;
    return now && start && draftFrom(drawing, { start, now, isFree: event.altKey, units });
  }

  function drop(): void {
    press.current = null;
    setDraft(null);
  }

  function move(event: ReactPointerEvent): void {
    const { current } = press;
    if (current && Math.hypot(event.clientX - current.x, event.clientY - current.y) > LONGEST_TAP) {
      current.isDrag = true;
    }
    setDraft(isAtOnce || current?.isDrag === true ? draftAt(event) : null);
  }

  function letGo(event: ReactPointerEvent): void {
    const { current } = press;
    if (!current) {
      return;
    }
    const drawn = isAtOnce || current.isDrag ? draftAt(event) : null;
    drop();
    if (drawn) {
      drawing.onDraw(drawn);
    } else if (!current.isDrag) {
      drawing.onChoose(roomUnder(sketch, current.start));
    }
  }

  useEscape(draft !== null && !isAtOnce, drop);

  return {
    draft,
    handleDown: (event) => {
      const start = spotAt(event);
      if (start && isPlainPress(event.nativeEvent)) {
        event.currentTarget.setPointerCapture(event.pointerId);
        press.current = { start, x: event.clientX, y: event.clientY, isDrag: false };
      }
    },
    handleMove: move,
    handleUp: letGo,
    handleLeave: () => {
      if (!press.current) {
        setDraft(null);
      }
    },
    handleCancel: drop,
  };
}

function useEscape(isDrawing: boolean, drop: () => void): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      drop();
    }
  });
  useEffect(() => {
    if (!isDrawing) {
      return;
    }
    const listener = (event: KeyboardEvent): void => press(event);
    globalThis.addEventListener("keydown", listener, true);
    return () => globalThis.removeEventListener("keydown", listener, true);
  }, [isDrawing]);
}
