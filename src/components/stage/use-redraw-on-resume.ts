import { invalidate } from "@react-three/fiber";
import { useEffect } from "react";

export function useRedrawOnResume(isPaused: boolean): void {
  useEffect(() => {
    if (!isPaused) {
      invalidate();
    }
  }, [isPaused]);
}
