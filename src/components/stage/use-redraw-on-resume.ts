import { useEffect } from "react";

import { redraw } from "./redraw.ts";

export function useRedrawOnResume(isPaused: boolean): void {
  useEffect(() => {
    if (!isPaused) {
      redraw();
    }
  }, [isPaused]);
}
