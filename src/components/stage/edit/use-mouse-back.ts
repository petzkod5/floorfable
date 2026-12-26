import { useEffect, useRef } from "react";

import { wasPointedLast } from "../../use-pointing-mark.ts";
import { holdMouse } from "../use-mouse-look.ts";
import type { Paint } from "./editing.ts";

export function useMouseBack(canvas: HTMLCanvasElement, paint: Paint | null): void {
  const lastPaint = useRef(paint);

  useEffect(() => {
    if (paint === null || paint === lastPaint.current) {
      return;
    }
    lastPaint.current = paint;
    if (!wasPointedLast() || !globalThis.matchMedia("(pointer: fine)").matches) {
      return;
    }
    const leaving = new AbortController();
    void holdMouse(canvas, leaving.signal);
    return () => leaving.abort();
  }, [canvas, paint]);
}
