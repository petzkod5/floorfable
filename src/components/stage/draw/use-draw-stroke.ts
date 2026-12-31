import { useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import { isOutlineTool } from "./drawing.ts";
import { useOutline } from "./use-outline.ts";
import { LONGEST_TAP, NEAR_ENOUGH, spotAt, useEscape, useStroke } from "./use-stroke.ts";
import type { StrokeControl, StrokeOptions } from "./use-stroke.ts";

type Press = { x: number; y: number };

export function useDrawStroke(options: StrokeOptions): StrokeControl {
  const { drawing, units, scale } = options;
  const stroke = useStroke(options);
  const outline = useOutline({ drawing, units, reach: NEAR_ENOUGH / (scale?.pixelsPerMeter ?? 1) });
  const press = useRef<Press | null>(null);
  useEscape(outline.isBegun, outline.drop);

  function placeCorner(event: ReactPointerEvent): void {
    const at = spotAt(event, options);
    if (at && press.current) {
      outline.place({ at, isFree: event.altKey });
    }
    press.current = null;
  }

  function begin(event: ReactPointerEvent): void {
    const isMain = event.isPrimary && event.button === 0;
    press.current = isOutlineTool(drawing.tool) && isMain ? { x: event.clientX, y: event.clientY } : null;
    if (outline.isBegun) {
      event.currentTarget.setPointerCapture(event.pointerId);
    } else {
      stroke.handleDown(event);
    }
  }

  function letGo(event: ReactPointerEvent): void {
    const { current } = press;
    const isTap = current && Math.hypot(event.clientX - current.x, event.clientY - current.y) <= LONGEST_TAP;
    if (outline.isBegun || (isTap === true && stroke.draft === null)) {
      stroke.handleCancel(event);
      placeCorner(event);
    } else {
      stroke.handleUp(event);
    }
  }

  return {
    ...stroke,
    draft: outline.draft ?? stroke.draft,
    typed: outline.isBegun ? outline.typed : stroke.typed,
    handleDown: begin,
    handleMove: (event) => {
      const at = outline.isBegun ? spotAt(event, options) : null;
      if (at) {
        outline.point({ at, isFree: event.altKey });
      } else {
        stroke.handleMove(event);
      }
    },
    handleUp: letGo,
  };
}
