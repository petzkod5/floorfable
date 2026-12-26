import { useRef } from "react";
import type { RefObject } from "react";

import { rememberDeed } from "../used-hints.ts";

type Controls = { getAzimuthalAngle: () => number; getPolarAngle: () => number; getDistance: () => number };
type Seen = { heading: number; pitch: number; distance: number };

const LEAST_TURN = 0.1;
const LEAST_ZOOM = 0.03;

export function useSeenMoves(controls: RefObject<Controls | null>): Record<"start" | "end", () => void> {
  const before = useRef<Seen | null>(null);
  return {
    start: () => {
      before.current = seenBy(controls.current);
    },
    end: () => {
      const now = seenBy(controls.current);
      if (before.current && now) {
        rememberMoves(before.current, now);
      }
    },
  };
}

function seenBy(controls: Controls | null): Seen | null {
  return (
    controls && {
      heading: controls.getAzimuthalAngle(),
      pitch: controls.getPolarAngle(),
      distance: controls.getDistance(),
    }
  );
}

function rememberMoves(before: Seen, now: Seen): void {
  if (Math.hypot(now.heading - before.heading, now.pitch - before.pitch) > LEAST_TURN) {
    rememberDeed("orbit");
  }
  if (Math.abs(now.distance / before.distance - 1) > LEAST_ZOOM) {
    rememberDeed("zoom");
  }
}
