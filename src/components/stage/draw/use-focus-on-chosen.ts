import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import type { Sketch } from "../../../lib/draw/sketch.ts";

export function useFocusOnChosen(board: RefObject<HTMLElement | null>, sketch: Sketch): () => void {
  const leaving = useRef<Sketch | null>(null);
  useLayoutEffect(() => {
    const { current } = board;
    if (current && leaving.current !== null && leaving.current !== sketch) {
      leaving.current = null;
      const wall =
        current.querySelector<SVGElement>(".draw-wall.chosen") ?? current.querySelector<SVGElement>(".draw-wall");
      wall?.focus();
    }
  }, [board, sketch]);
  return () => {
    leaving.current = sketch;
  };
}
