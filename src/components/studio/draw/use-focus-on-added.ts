import { useLayoutEffect, useRef } from "react";

import type { DrawingControl } from "./use-drawing.ts";

export function useFocusOnAdded({ chosen }: Pick<DrawingControl, "chosen">): () => void {
  const isAdding = useRef(false);
  useLayoutEffect(() => {
    if (isAdding.current && chosen !== null) {
      isAdding.current = false;
      document.querySelector<SVGElement>(".draw-room.chosen")?.focus();
    }
  }, [chosen]);
  return () => {
    isAdding.current = true;
  };
}
