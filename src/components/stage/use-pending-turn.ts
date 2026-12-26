import { invalidate } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";

import { clamp } from "../../lib/plan/geometry.ts";
import { prefersStillness } from "./prefers-stillness.ts";
import { NO_TURN } from "./view-turns.ts";
import type { Turn, ViewTurns } from "./view-turns.ts";

export type PendingTurn = { take: (delta: number) => Turn | null; aim: (by: Turn) => void; stop: () => void };

const MOST_AHEAD = 1.2;
const QUICKNESS = 7;
const NEARLY_THERE = 0.004;
const FIRST_FRAME = 1 / 60;
const LONGEST_FRAME = 0.1;
const MILLISECONDS_BETWEEN_JUMPS = 100;

export function usePendingTurn(turns: ViewTurns | undefined): PendingTurn {
  const pending = useRef(NO_TURN);
  const isTurning = useRef(false);
  const lastJump = useRef(-Infinity);

  const control = useMemo<PendingTurn>(
    () => ({
      take: (delta) => {
        const farthest = Math.max(...Object.values(pending.current).map((steps) => Math.abs(steps)));
        if (farthest === 0) {
          isTurning.current = false;
          return null;
        }
        const seconds = isTurning.current ? Math.min(delta, LONGEST_FRAME) : FIRST_FRAME;
        const isLast = farthest < NEARLY_THERE || prefersStillness();
        const now = scaled(pending.current, isLast ? 1 : 1 - Math.exp(-QUICKNESS * seconds));
        pending.current = sumOf(pending.current, scaled(now, -1));
        isTurning.current = true;
        invalidate();
        return now;
      },
      aim: (by) => {
        pending.current = by;
        invalidate();
      },
      stop: () => {
        pending.current = NO_TURN;
      },
    }),
    [],
  );

  useEffect(
    () =>
      turns?.subscribe((by) => {
        const now = performance.now();
        if (prefersStillness() && now - lastJump.current < MILLISECONDS_BETWEEN_JUMPS) {
          return;
        }
        lastJump.current = now;
        control.aim(withinReach(sumOf(pending.current, by)));
      }),
    [turns, control],
  );

  return control;
}

function sumOf(first: Turn, second: Turn): Turn {
  return { left: first.left + second.left, up: first.up + second.up, closer: first.closer + second.closer };
}

function scaled({ left, up, closer }: Turn, share: number): Turn {
  return { left: left * share, up: up * share, closer: closer * share };
}

function withinReach({ left, up, closer }: Turn): Turn {
  return {
    left: clamp(left, -MOST_AHEAD, MOST_AHEAD),
    up: clamp(up, -MOST_AHEAD, MOST_AHEAD),
    closer: clamp(closer, -MOST_AHEAD, MOST_AHEAD),
  };
}
