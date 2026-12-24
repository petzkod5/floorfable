"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { StageLook } from "../../stage/stage-look.ts";
import { formatClock } from "../../sun/day-format.ts";
import { Glyph } from "../shared/Glyph.tsx";
import { PrototypeFrame } from "../shared/PrototypeFrame.tsx";
import { shotOfHome, STRAIGHT_DOWN } from "../shared/shots.ts";
import { TimeSlider } from "../shared/TimeSlider.tsx";
import { useNarrow } from "../shared/use-narrow.ts";
import { usePrototype } from "../shared/use-prototype.ts";
import type { Prototype } from "../shared/use-prototype.ts";
import { useShortcuts } from "../shared/use-shortcuts.ts";
import { PaintCards } from "./PaintCards.tsx";
import { ViewWords } from "./ViewWords.tsx";
import type { PaperView } from "./ViewWords.tsx";

import styles from "./paper.module.css";

const CARD: StageLook = {
  backdrop: "#e6eaf0",
  cutEdge: "#1c2333",
  ground: "sweep",
  cloth: "#e6eaf0",
  line: null,
  followsSky: false,
  shadow: 0.3,
  clay: "#f3f5f8",
  isRoofed: false,
};
const FINISHED: StageLook = { ...CARD, clay: null };
const SPRING_MORNING = { date: "2026-05-02", minutes: 570 };
const FROM_THE_CORNER = [-0.56, 0.86, 0.72] as const;
const LONG_LENS = 16;
const SHORT_LENS = 38;
const INSET = { left: 60, right: 140, top: 20, bottom: 70 };
const NARROW_INSET = { left: 0, right: 0, top: 40, bottom: 170 };

export function Paper(): ReactNode {
  const prototype = usePrototype({ isSunny: true, moment: SPRING_MORNING });
  const { isWalking, walkIn, leave, setFurnished, isFurnished, booth } = prototype;
  const [isPlan, setIsPlan] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const look = isFinished ? FINISHED : CARD;
  const isNarrow = useNarrow();
  const shot = useMemo(
    () =>
      shotOfHome(
        prototype.plan,
        isPlan ? STRAIGHT_DOWN : FROM_THE_CORNER,
        isNarrow ? SHORT_LENS : LONG_LENS,
        isNarrow ? NARROW_INSET : INSET,
      ),
    [prototype.plan, isPlan, isNarrow],
  );

  function show(view: PaperView): void {
    if (view === "walk") {
      walkIn();
      return;
    }
    setIsPlan(view === "plan");
    leave();
  }

  useShortcuts({
    1: () => show("model"),
    2: () => show("plan"),
    3: () => show("walk"),
    f: () => setFurnished(!isFurnished),
    m: () => setIsFinished(!isFinished),
    p: () => booth.current?.takePhoto(),
  });

  return (
    <PrototypeFrame
      prototype={prototype}
      skin={styles["root"]}
      look={isWalking ? { ...look, isRoofed: true } : look}
      shot={shot}
    >
      <div className={styles["finish"]} role="group" aria-label="Materials">
        <button type="button" aria-pressed={!isFinished} onClick={() => setIsFinished(false)}>
          Card
        </button>
        <button type="button" aria-pressed={isFinished} onClick={() => setIsFinished(true)}>
          Real materials
        </button>
        <button type="button" aria-pressed={isFurnished} onClick={() => setFurnished(!isFurnished)}>
          Furniture
        </button>
        <button type="button" aria-label="Take a photo" onClick={() => booth.current?.takePhoto()}>
          <Glyph name="camera" />
        </button>
      </div>
      <PaintCards prototype={prototype} />
      <ViewWords view={shownView(isWalking, isPlan)} onChange={show} />
      <Hour prototype={prototype} />
    </PrototypeFrame>
  );
}

function shownView(isWalking: boolean, isPlan: boolean): PaperView {
  if (isWalking) {
    return "walk";
  }
  return isPlan ? "plan" : "model";
}

function Hour({ prototype }: { prototype: Prototype }): ReactNode {
  const { sun, isSunny, setSunny } = prototype;
  return (
    <div className={styles["hour"]}>
      <button type="button" aria-pressed={isSunny} onClick={() => setSunny(!isSunny)}>
        <Glyph name="sun" size={16} />
        {isSunny ? formatClock(sun.minutes) : "Even light"}
      </button>
      <TimeSlider prototype={prototype} />
    </div>
  );
}
