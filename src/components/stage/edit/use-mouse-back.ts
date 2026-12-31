import { useEffect, useRef } from "react";

import { isMouseHeld } from "../../held-mouse.ts";
import { wasPointedLast } from "../../use-pointing-mark.ts";
import { holdMouse } from "../use-mouse-look.ts";

export function useMouseBack(canvas: HTMLCanvasElement, inHand: object | null): void {
  const last = useRef(inHand);

  useEffect(() => {
    if (inHand === null || inHand === last.current) {
      return;
    }
    last.current = inHand;
    if (isMouseHeld() || !wasPointedLast() || !globalThis.matchMedia("(pointer: fine)").matches) {
      return;
    }
    const leaving = new AbortController();
    void holdMouse(canvas, leaving.signal);
    return () => leaving.abort();
  }, [canvas, inHand]);
}
