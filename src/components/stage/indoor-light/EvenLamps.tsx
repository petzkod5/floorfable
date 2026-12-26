import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import type { Level } from "../../../lib/house/level.ts";
import { isUnderRoof } from "../../../lib/plan/roof.ts";
import type { EntryRef } from "../entry.ts";
import { EVEN_LAMP_COLOR, evenLamps, lampLight } from "../lamps.ts";
import { adjustTo } from "./eyes.ts";

type EvenLampsProps = { floor: Level; entry: EntryRef };

const BEFORE_THE_BACKDROP = -0.6;

export function EvenLamps({ floor, entry }: EvenLampsProps): ReactNode {
  const indoors = useRef(1);
  useEffect(() => turnOff, []);
  useFrame(({ camera }, delta) => {
    const before = indoors.current;
    indoors.current = adjustTo(isUnderRoof(camera.position, floor.cover), before, delta);
    const share = lampLight.value * entry.current.progress * indoors.current;
    evenLamps.value.copy(EVEN_LAMP_COLOR).multiplyScalar(share);
    if (indoors.current !== before) {
      invalidate();
    }
  }, BEFORE_THE_BACKDROP);
  return null;
}

function turnOff(): void {
  evenLamps.value.setScalar(0);
  invalidate();
}
