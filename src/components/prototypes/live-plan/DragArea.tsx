import { useRef } from "react";
import type { PointerEvent, ReactNode, RefObject } from "react";

import type { Spot } from "../../../lib/plan/geometry.ts";
import { spotUnder } from "../shared/plan-frame.ts";

export type Drawing = RefObject<SVGSVGElement | null>;
type DragAreaProps = { drawing: Drawing; onStart: (spot: Spot) => (spot: Spot) => void; children: ReactNode };

export function DragArea({ drawing, onStart, children }: DragAreaProps): ReactNode {
  const move = useRef<((spot: Spot) => void) | null>(null);

  function grab(event: PointerEvent): void {
    const spot = drawing.current && spotUnder(drawing.current, event);
    if (spot && event.button === 0) {
      event.currentTarget.setPointerCapture(event.pointerId);
      move.current = onStart(spot);
    }
  }

  function drag(event: PointerEvent): void {
    const spot = move.current && drawing.current && spotUnder(drawing.current, event);
    if (spot) {
      move.current?.(spot);
    }
  }

  return (
    <g
      onPointerDown={grab}
      onPointerMove={drag}
      onLostPointerCapture={() => {
        move.current = null;
      }}
    >
      {children}
    </g>
  );
}
