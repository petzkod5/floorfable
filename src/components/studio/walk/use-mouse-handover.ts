import { useEffect, useEffectEvent, useRef } from "react";

import { freeMouse, isMouseHeld } from "../../held-mouse.ts";
import { holdMouse } from "../../stage/use-mouse-look.ts";
import { wasPointedLast } from "../../use-pointing-mark.ts";

export type WalkMoment = "away" | "walking" | "choosing";

export function useMouseHandover(moment: WalkMoment, onWalkOn: () => void): void {
  const wasChoosing = useRef(false);
  const walkOn = useEffectEvent(onWalkOn);

  useEffect(() => {
    const leaving = new AbortController();
    const { signal } = leaving;
    if (moment === "choosing") {
      freeMouse();
      const seeMouse = (): void => {
        if (isMouseHeld()) {
          walkOn();
        }
      };
      document.addEventListener("pointerlockchange", seeMouse, { signal });
    } else if (moment === "walking" && wasChoosing.current) {
      takeMouseBack(signal);
    }
    wasChoosing.current = moment === "choosing";
    return () => leaving.abort();
  }, [moment]);
}

function takeMouseBack(leaving: AbortSignal): void {
  const canvas = document.querySelector(".stage")?.querySelector("canvas");
  const mayHold = wasPointedLast() && globalThis.matchMedia("(pointer: fine)").matches;
  if (canvas && mayHold && !isMouseHeld()) {
    void holdMouse(canvas, leaving);
  }
}
