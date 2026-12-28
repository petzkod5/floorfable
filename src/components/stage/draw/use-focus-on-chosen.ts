import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import type { Sketch } from "../../../lib/draw/sketch.ts";

export function useFocusOnChosen(board: RefObject<HTMLElement | null>, sketch: Sketch, mark: string): () => void {
  const leaving = useRef<Sketch | null>(null);
  useLayoutEffect(() => {
    const { current } = board;
    if (current && leaving.current !== null && leaving.current !== sketch) {
      leaving.current = null;
      const [next] = [`.${mark}.chosen`, `.${mark}`, ".draw-wall"].flatMap(
        (wanted) => current.querySelector<SVGElement>(wanted) ?? [],
      );
      next?.focus();
    }
  }, [board, sketch, mark]);
  return () => {
    leaving.current = sketch;
  };
}
