import { useEffect, useRef } from "react";

import { holdMouse } from "../use-mouse-look.ts";
import type { Paint } from "./editing.ts";

export function useMouseBack(canvas: HTMLCanvasElement, paint: Paint | null): void {
  const lastPaint = useRef(paint);

  useEffect(() => {
    const isJustChosen = paint !== null && paint !== lastPaint.current;
    lastPaint.current = paint;
    if (!isJustChosen || !globalThis.matchMedia("(pointer: fine)").matches) {
      return;
    }
    const leaving = new AbortController();
    void holdMouse(canvas, leaving.signal);
    return () => leaving.abort();
  }, [canvas, paint]);
}
