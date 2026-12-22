import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactNode } from "react";

import { typicalFrame } from "../../../lib/pace.ts";
import { loadAt, MOVING_PICTURES } from "../../../lib/pixel-budget.ts";
import { RISE_SECONDS } from "../../../lib/plan/rise.ts";
import { lowerQuality, mayLowerQuality } from "../../quality/use-quality.ts";
import type { MotionRef } from "../motion.ts";
import { reportFrames, stepInUse } from "../pace-in-use.ts";
import type { RiseRef } from "../rise.ts";

const STRUGGLING = 2;
const FRAMES_TO_GET_GOING = 2;

export function PaceWatch({ motion, rise }: { motion: MotionRef; rise: RiseRef }): ReactNode {
  const stamps = useRef<number[]>([]);

  useFrame(({ gl, size }) => {
    if (!motion.current.isMoving || rise.current.seconds < RISE_SECONDS) {
      stamps.current = [];
      if (!motion.current.isMoving && stepInUse() >= STRUGGLING && mayLowerQuality()) {
        lowerQuality();
      }
      return;
    }
    stamps.current.push(performance.now());
    const time = typicalFrame(gapsBetween(stamps.current.slice(FRAMES_TO_GET_GOING)));
    if (time !== null) {
      stamps.current = [];
      reportFrames(
        time,
        MOVING_PICTURES.map((_, step) => loadAt(step, size, gl.getPixelRatio())),
      );
    }
  });

  return null;
}

function gapsBetween(stamps: number[]): number[] {
  return stamps.slice(1).map((stamp, index) => stamp - (stamps[index] ?? stamp));
}
