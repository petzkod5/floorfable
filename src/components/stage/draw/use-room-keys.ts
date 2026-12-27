import { useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";

import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { ARROW_WAYS } from "./arrow-ways.ts";
import type { Drawing, RoomDraft } from "./drawing.ts";
import { STEP } from "./steps.ts";
import { usePause } from "./use-pause.ts";

type Nudge = Extract<RoomDraft, { kind: "move" }>;
export type RoomKeys = {
  draft: RoomDraft | null;
  press: (event: ReactKeyboardEvent, room: number) => void;
  settle: () => void;
};

const LARGE_STEP = 10;

export function useRoomKeys(drawing: Drawing, units: Units): RoomKeys {
  const [nudge, setNudge] = useState<Nudge | null>(null);

  function step(room: number, way: Spot, meters: number): void {
    const before = nudge?.room === room ? nudge.by : { x: 0, z: 0 };
    const next: Nudge = { kind: "move", room, by: { x: before.x + way.x * meters, z: before.z + way.z * meters } };
    const { refusal } = isStill(next, units) ? { refusal: null } : drawing.build(next);
    if (refusal === null) {
      setNudge(next);
    } else {
      drawing.onSay(shortReason(refusal));
    }
  }

  function settle(): void {
    setNudge(null);
    if (nudge && !isStill(nudge, units)) {
      drawing.onDraw(nudge);
    }
  }

  function leave(): void {
    setNudge(null);
    if (!nudge) {
      drawing.walls.onLeave();
    }
  }

  usePause(nudge, settle);

  return {
    draft: nudge && !isStill(nudge, units) ? nudge : null,
    press: (event, room) => {
      const way = ARROW_WAYS.get(event.key);
      const meters = STEP[units] * (event.shiftKey ? LARGE_STEP : 1);
      const act = way ? (): void => step(room, way, meters) : { Enter: settle, Escape: leave }[event.key];
      if (act && !(event.ctrlKey || event.metaKey || event.altKey)) {
        event.preventDefault();
        event.stopPropagation();
        act();
      }
    },
    settle,
  };
}

function isStill({ by }: Nudge, units: Units): boolean {
  return Math.hypot(by.x, by.z) < STEP[units] / 2;
}
