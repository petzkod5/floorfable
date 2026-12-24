"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { StageLook } from "../../stage/stage-look.ts";
import { formatClock } from "../../sun/day-format.ts";
import { PrototypeFrame } from "../shared/PrototypeFrame.tsx";
import { shotOfHome, STRAIGHT_DOWN } from "../shared/shots.ts";
import { usePrototype } from "../shared/use-prototype.ts";
import type { Prototype } from "../shared/use-prototype.ts";
import { useRoomHere } from "../shared/use-room-here.ts";
import { CommandBar } from "./CommandBar.tsx";
import { commandsFor, findCommands } from "./commands.ts";
import type { Command } from "./commands.ts";
import { keep, previewed } from "./look.ts";
import type { Look } from "./look.ts";

import styles from "./one-line.module.css";

const DUSK: StageLook = {
  backdrop: "#8592b5",
  cutEdge: "#171c30",
  ground: "sweep",
  cloth: "#8592b5",
  line: null,
  followsSky: false,
  shadow: 0.4,
  clay: null,
  isRoofed: true,
};
const FROM_THE_SIDE = [0.5, 0.8, 0.66] as const;
const INSET = { left: 0, right: 0, top: 30, bottom: 110 };
const OPEN_INSET = { ...INSET, bottom: 230 };

export function OneLine(): ReactNode {
  const prototype = usePrototype({ isSunny: false });
  const [isPlan, setIsPlan] = useState(false);
  const [trying, setTrying] = useState<Look>({});
  const looksDown = trying.isPlan ?? isPlan;
  const [isOpen, setIsOpen] = useState(false);
  const closed = useMemo(
    () => shotOfHome(prototype.plan, looksDown ? STRAIGHT_DOWN : FROM_THE_SIDE, 32, INSET),
    [prototype.plan, looksDown],
  );
  const shot = useMemo(() => (isOpen ? { ...closed, inset: OPEN_INSET } : closed), [closed, isOpen]);
  const here = useRoomHere(prototype.plan.rooms, prototype.poses);
  const { isSunny, sun, isWalking } = prototype;
  const place = isWalking ? (here?.name ?? "Outside") : "From above";

  function run({ look, act }: Command): void {
    if (look) {
      keep(prototype, look);
      setIsPlan(look.isPlan ?? isPlan);
    }
    act?.();
  }

  return (
    <PrototypeFrame
      prototype={prototype}
      seen={previewed(prototype, trying)}
      skin={styles["root"]}
      look={DUSK}
      shot={shot}
    >
      <Suggestions prototype={prototype} onRun={run} />
      <CommandBar
        prototype={prototype}
        now={isSunny ? `${place}, ${formatClock(sun.minutes)}` : place}
        isOpen={isOpen}
        onOpen={setIsOpen}
        onTry={setTrying}
        onRun={run}
      />
    </PrototypeFrame>
  );
}

function Suggestions({ prototype, onRun }: { prototype: Prototype; onRun: (command: Command) => void }): ReactNode {
  return (
    <div className={styles["suggestions"]}>
      {findCommands(prototype, commandsFor(prototype), "")
        .slice(0, 4)
        .map((command) => (
          <button key={command.label} type="button" onClick={() => onRun(command)}>
            {command.swatch !== undefined && <i style={{ backgroundColor: command.swatch }} />}
            {command.label}
          </button>
        ))}
    </div>
  );
}
