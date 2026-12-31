import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";

import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { LONGEST_TAP, NEAR_ENOUGH, spotAt, useEscape } from "../draw/use-stroke.ts";
import type { StrokeControl } from "../draw/use-stroke.ts";
import type { PlanScale } from "../plan/plan-scale.ts";
import { isPlainPress } from "../plan/use-pointer-over.ts";
import { focusOnArea } from "./areas.ts";
import type { AreaDraft, Areas } from "./areas.ts";
import { grabArea, pullArea } from "./grab-area.ts";
import type { AreaGrab } from "./grab-area.ts";

export type AreaStrokeOptions = {
  board: RefObject<HTMLElement | null>;
  scale: PlanScale | null;
  areas: Areas;
  units: Units;
};
export type AreaStroke = Omit<StrokeControl, "draft"> & { draft: AreaDraft | null };
type Press = { start: Spot; grab: AreaGrab | null; x: number; y: number; isDrag: boolean };

export function useAreaPull(options: AreaStrokeOptions): AreaStroke {
  const { board, scale, areas, units } = options;
  const press = useRef<Press | null>(null);
  const [draft, setDraft] = useState<AreaDraft | null>(null);
  const reach = NEAR_ENOUGH / (scale?.pixelsPerMeter ?? 1);

  function draftAt(event: ReactPointerEvent): AreaDraft | null {
    const now = spotAt(event, options);
    const { start, grab = null, isDrag = false } = press.current ?? {};
    if (!now || !start || !grab || !isDrag) {
      return null;
    }
    const by = { x: now.x - start.x, z: now.z - start.z };
    return pullArea(areas, grab, { by, isFree: event.altKey, units, reach });
  }

  function drop(): void {
    press.current = null;
    setDraft(null);
  }

  function begin(event: ReactPointerEvent): void {
    const start = spotAt(event, options);
    if (start && isPlainPress(event.nativeEvent)) {
      event.currentTarget.setPointerCapture(event.pointerId);
      const { clientX: x, clientY: y } = event;
      press.current = { start, grab: grabArea(areas, start, reach), x, y, isDrag: false };
    }
  }

  function move(event: ReactPointerEvent): void {
    const { current } = press;
    if (current) {
      current.isDrag ||= Math.hypot(event.clientX - current.x, event.clientY - current.y) > LONGEST_TAP;
      setDraft(draftAt(event));
    }
  }

  function letGo(event: ReactPointerEvent): void {
    const { current } = press;
    const done = draftAt(event);
    drop();
    if (done) {
      areas.onDraw(done);
    }
    if (current?.grab) {
      const { area, part } = current.grab;
      focusOnArea(board.current, area.id, part?.kind === "corner" ? part.index : null);
    } else if (current?.isDrag === false) {
      areas.onChoose(null);
    }
  }

  useEscape(draft !== null, drop);

  return {
    draft,
    typed: "",
    handleDown: begin,
    handleMove: move,
    handleUp: letGo,
    handleLeave: move,
    handleCancel: drop,
  };
}
