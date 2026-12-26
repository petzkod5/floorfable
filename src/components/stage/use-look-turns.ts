import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useEffectEvent } from "react";
import type { RefObject } from "react";
import { MathUtils } from "three";

import type { Mark } from "./edit/use-mark.ts";
import type { EntryRef } from "./entry.ts";
import { turnLook } from "./look.ts";
import type { Look } from "./look.ts";
import { usePendingTurn } from "./use-pending-turn.ts";
import { RADIANS_PER_STEP } from "./view-turns.ts";
import type { ViewTurns } from "./view-turns.ts";

export type LookTurns = { look: RefObject<Look>; entry: EntryRef; turns: ViewTurns | undefined; mark: Mark | null };

const BEFORE_WALKER = -1.1;
const RIGHT_ABOVE = 0.5;

export function useLookTurns({ look, entry, turns, mark }: LookTurns): void {
  const camera = useThree((state) => state.camera);
  const { take, aim } = usePendingTurn(turns);

  const faceMark = useEffectEvent(({ middle }: Mark) => {
    const { heading, pitch } = look.current;
    const x = camera.position.x - middle.x;
    const z = camera.position.z - middle.z;
    const away = Math.hypot(x, z);
    const turn = away < RIGHT_ABOVE ? 0 : shortestTurn(Math.atan2(x, z) - heading);
    const tilt = Math.atan2(middle.y - camera.position.y, away) - pitch;
    aim({ left: turn / RADIANS_PER_STEP, up: tilt / RADIANS_PER_STEP, closer: 0 });
  });

  useEffect(() => {
    if (mark) {
      faceMark(mark);
    }
  }, [mark]);
  useEffect(
    () =>
      turns?.subscribe(() => {
        entry.current.skip = true;
      }),
    [turns, entry],
  );

  useFrame((_, delta) => {
    const turn = entry.current.progress === 1 ? take(delta) : null;
    if (turn) {
      turnLook(look, turn.left * RADIANS_PER_STEP, turn.up * RADIANS_PER_STEP);
    }
  }, BEFORE_WALKER);
}

function shortestTurn(radians: number): number {
  return MathUtils.euclideanModulo(radians + Math.PI, 2 * Math.PI) - Math.PI;
}
