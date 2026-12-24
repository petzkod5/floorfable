import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";

import { isHeldBy } from "../use-mouse-look.ts";

export function useCenterAim(isEditing: boolean, walking: boolean): void {
  const canvas = useThree(({ gl }) => gl.domElement);
  const get = useThree((state) => state.get);

  useEffect(() => {
    if (!isEditing) {
      return;
    }
    const { events, setEvents } = get();
    const computeFromPointer = events.compute;
    const listeners = new AbortController();
    setEvents({
      compute: (event, state, previous) => {
        if (isHeldBy(canvas)) {
          state.raycaster.setFromCamera(state.pointer.set(0, 0), state.camera);
        } else {
          computeFromPointer?.(event, state, previous);
        }
      },
    });
    canvas.addEventListener("contextmenu", (event) => event.preventDefault(), { signal: listeners.signal });
    return () => {
      setEvents({ ...(computeFromPointer && { compute: computeFromPointer }) });
      listeners.abort();
    };
  }, [canvas, get, isEditing]);

  useFrame(({ camera, events }) => {
    if (isEditing && walking && (isHeldBy(canvas) || canvas.matches(":hover"))) {
      camera.updateMatrixWorld();
      events.update?.();
    }
  });
}
