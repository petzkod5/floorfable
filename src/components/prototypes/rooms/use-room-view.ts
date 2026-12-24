import { useMemo } from "react";

import type { Bounds } from "../../../lib/plan/geometry.ts";
import type { Plan, Room } from "../../../lib/plan/model.ts";
import type { Shot } from "../../stage/framing.ts";
import { frameAround } from "../shared/plan-frame.ts";
import { shotOfHome, shotOfRoom } from "../shared/shots.ts";
import { useNarrow } from "../shared/use-narrow.ts";
import { cutOut } from "./cut-out.ts";

type RoomView = { shot: Shot; whole: Bounds; kept: Bounds };

const INSET = { left: 290, right: 20, top: 30, bottom: 130 };
const NARROW_INSET = { left: 0, right: 0, top: 210, bottom: 130 };
const OF_HOME = [0.42, 0.86, 0.7] as const;
const OF_ROOM = [0.3, 0.95, 0.62] as const;
const LENS = 32;

export function useRoomView(plan: Plan, room: Room | null): RoomView {
  const inset = useNarrow() ? NARROW_INSET : INSET;
  const shot = useMemo(
    () => (room ? shotOfRoom(room, OF_ROOM, LENS, inset) : shotOfHome(plan, OF_HOME, LENS, inset)),
    [room, plan, inset],
  );
  const whole = useMemo(() => frameAround(plan, plan.width), [plan]);
  const kept = useMemo(() => (room ? cutOut(room, plan.walls) : whole), [room, plan, whole]);
  return { shot, whole, kept };
}
