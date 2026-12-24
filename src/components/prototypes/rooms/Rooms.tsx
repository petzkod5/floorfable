"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import { Cutaway } from "../../stage/Cutaway.tsx";
import type { StageLook } from "../../stage/stage-look.ts";
import { PrototypeFrame } from "../shared/PrototypeFrame.tsx";
import { usePrototype } from "../shared/use-prototype.ts";
import { useShortcuts } from "../shared/use-shortcuts.ts";
import { tintFor } from "./room-tints.ts";
import { RoomCard } from "./RoomCard.tsx";
import { RoomStrip } from "./RoomStrip.tsx";
import { Tools } from "./Tools.tsx";
import { useRoomView } from "./use-room-view.ts";
import { useTriedPaint } from "./use-tried-paint.ts";

import styles from "./rooms.module.css";

export function Rooms(): ReactNode {
  const prototype = usePrototype({ isSunny: false });
  const { plan, isWalking, leave, walkInto } = prototype;
  const [shown, setShown] = useState(-1);
  const room = plan.rooms[shown] ?? null;
  const { shot, whole, kept } = useRoomView(plan, room);
  const { color, seen, tryOut, lay } = useTriedPaint(prototype, room);
  const tint = tintFor(room?.kind ?? null, color);
  const look = useMemo(() => lookWith(tint), [tint]);
  const cutaway = useMemo(() => <Cutaway kept={kept} start={whole} />, [kept, whole]);

  function show(index: number): void {
    const next = plan.rooms[index];
    tryOut(null);
    setShown(index);
    if (isWalking && next) {
      walkInto(next);
    } else {
      leave();
    }
  }

  function turnPage(by: number): void {
    const count = plan.rooms.length + 1;
    if (!isWalking) {
      show(((shown + 1 + by + count) % count) - 1);
    }
  }

  useShortcuts({ arrowright: () => turnPage(1), arrowleft: () => turnPage(-1) });

  return (
    <PrototypeFrame
      prototype={prototype}
      seen={seen}
      skin={styles["root"]}
      look={look}
      shot={shot}
      back={tint}
      inScene={cutaway}
      isRoom={room !== null}
    >
      <RoomCard room={room} prototype={prototype} color={color} onTry={tryOut} onPaint={lay} />
      <Tools prototype={prototype} />
      <RoomStrip prototype={seen} shown={shown} onShow={show} />
    </PrototypeFrame>
  );
}

function lookWith(tint: string): StageLook {
  return {
    backdrop: tint,
    cutEdge: "#23292b",
    ground: "sweep",
    cloth: tint,
    line: null,
    followsSky: false,
    shadow: 0.28,
    clay: null,
    isRoofed: true,
  };
}
