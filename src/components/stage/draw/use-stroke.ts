import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";

import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { spotUnder } from "../plan/plan-scale.ts";
import type { PlanScale } from "../plan/plan-scale.ts";
import { isPlainPress } from "../plan/use-pointer-over.ts";
import { draftFrom } from "./draft-from.ts";
import type { Draft, Sketching, SketchTool } from "./drawing.ts";
import { grabAt } from "./grab.ts";
import type { Grab } from "./grab.ts";
import { useTypedLength } from "./use-typed-length.ts";

export type StrokeOptions = {
  board: RefObject<HTMLElement | null>;
  scale: PlanScale | null;
  drawing: Sketching;
  units: Units;
};
type Handler = (event: ReactPointerEvent) => void;
export type StrokeControl = Record<
  "handleDown" | "handleMove" | "handleUp" | "handleLeave" | "handleCancel",
  Handler
> & {
  draft: Draft | null;
  typed: string;
};
type Press = { start: Spot; grab: Grab; x: number; y: number; isDrag: boolean };

export const LONGEST_TAP = 5;
export const NEAR_ENOUGH = 10;
const AT_ONCE = new Set<SketchTool>(["door", "window", "passage", "close"]);

export function useStroke(options: StrokeOptions): StrokeControl {
  const { scale, drawing, units } = options;
  const press = useRef<Press | null>(null);
  const [drawn, setDrawn] = useState<Draft | null>(null);
  const { draft, typed, forget } = useTypedLength(drawn, units, (done) => {
    drop();
    drawing.onDraw(done);
  });
  const isAtOnce = AT_ONCE.has(drawing.tool);
  const reach = NEAR_ENOUGH / (scale?.pixelsPerMeter ?? 1);

  function draftAt(event: ReactPointerEvent): Draft | null {
    const now = spotAt(event, options);
    const { start = now, grab = null } = press.current ?? {};
    return now && start && draftFrom(drawing, { start, now, isFree: event.altKey, units, reach, grab });
  }

  function drop(): void {
    press.current = null;
    setDrawn(null);
    forget();
  }

  function begin(event: ReactPointerEvent): void {
    const start = spotAt(event, options);
    if (start && isPlainPress(event.nativeEvent)) {
      event.currentTarget.setPointerCapture(event.pointerId);
      const grab = grabAt(drawing, start, reach);
      press.current = { start, grab, x: event.clientX, y: event.clientY, isDrag: false };
    }
  }

  function move(event: ReactPointerEvent): void {
    const { current } = press;
    if (current) {
      current.isDrag ||= Math.hypot(event.clientX - current.x, event.clientY - current.y) > LONGEST_TAP;
    }
    setDrawn(isAtOnce || current?.isDrag === true ? draftAt(event) : null);
  }

  function letGo(event: ReactPointerEvent): void {
    const { current } = press;
    const done = typed !== "" && draft ? draft : draftAt(event);
    drop();
    if (current) {
      finishStroke(current, isAtOnce || current.isDrag ? done : null, drawing);
    }
  }

  useEscape(draft !== null && !isAtOnce, drop);

  return {
    draft,
    typed,
    handleDown: begin,
    handleMove: move,
    handleUp: letGo,
    handleLeave: () => {
      if (!press.current) {
        setDrawn(null);
      }
    },
    handleCancel: drop,
  };
}

export function spotAt(
  { nativeEvent }: ReactPointerEvent,
  { board, scale }: Pick<StrokeOptions, "board" | "scale">,
): Spot | null {
  return board.current && scale && spotUnder(board.current, scale, nativeEvent);
}

function finishStroke({ isDrag, grab }: Press, done: Draft | null, drawing: Sketching): void {
  if (done) {
    drawing.onDraw(done);
  } else if (!isDrag) {
    chooseGrabbed(grab, drawing);
  }
}

function chooseGrabbed(grab: Grab, { walls, openings, onChoose }: Sketching): void {
  if (grab && "opening" in grab) {
    openings.onChoose(grab.opening);
  } else if (grab?.kind === "wall") {
    walls.onChoose(grab.wall);
  } else if (grab?.kind !== "end") {
    onChoose(grab?.room ?? null);
  }
}

export function useEscape(isDrawing: boolean, drop: () => void): void {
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
