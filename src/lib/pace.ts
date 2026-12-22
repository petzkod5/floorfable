import { itemAt } from "./item-at.ts";

export type Pace = {
  step: number;
  tried: { from: number; time: number } | null;
  isSuspect: boolean;
  isSettled: boolean;
};

const SLOWEST_SMOOTH_FRAME = 17.8;
const GOAL = 13;
const WORTHWHILE = 0.9;
const LONGEST_FRAME = 250;
const FRAMES_TO_JUDGE = 24;
const FEWEST_FRAMES = 5;
const PATIENCE = 800;
const HICCUPS_FORGIVEN = 3;
const HICCUP = 2.5;
const STRUGGLING = 2;

export function atFullPace(): Pace {
  return { step: 0, tried: null, isSuspect: false, isSettled: false };
}

export function typicalFrame(times: number[]): number | null {
  const counted = times.map((time) => Math.min(time, LONGEST_FRAME));
  const isLongEnough = counted.length >= FEWEST_FRAMES && sumOf(counted) >= PATIENCE;
  if (!isLongEnough && counted.length < FRAMES_TO_JUDGE) {
    return null;
  }
  const sorted = counted.toSorted((first, second) => first - second);
  const middle = itemAt(sorted, Math.floor(sorted.length / 2));
  const mayForgive = Math.min(HICCUPS_FORGIVEN, Math.floor(sorted.length / 4));
  const usual = sorted.filter((time, index) => index < sorted.length - mayForgive || time <= middle * HICCUP);
  return sumOf(usual) / usual.length;
}

function sumOf(times: number[]): number {
  return times.reduce((sum, time) => sum + time, 0);
}

export function adjustPace(pace: Pace, time: number, loads: number[]): Pace {
  if (pace.isSettled) {
    return pace;
  }
  const isSmooth = time <= SLOWEST_SMOOTH_FRAME;
  if (pace.tried && !isSmooth && time > pace.tried.time * WORTHWHILE) {
    return giveUpOn(pace, pace.tried.from, loads.length - 1);
  }
  const proven = { ...pace, tried: null, isSuspect: !isSmooth };
  const needsProof = pace.step === 0 && !pace.isSuspect;
  if (isSmooth || needsProof || pace.step === loads.length - 1) {
    return proven;
  }
  return { ...proven, step: findStep(pace.step, time, loads), tried: { from: pace.step, time } };
}

export function isStruggling({ step, tried }: Pace): boolean {
  return step >= STRUGGLING && tried === null;
}

function giveUpOn(pace: Pace, from: number, last: number): Pace {
  return pace.step === last ? { ...atFullPace(), step: from, isSettled: true } : { ...pace, step: last };
}

function findStep(step: number, time: number, loads: number[]): number {
  const affordable = (itemAt(loads, step) * GOAL) / time;
  const found = loads.findIndex((load, index) => index > step && load <= affordable);
  return found === -1 ? loads.length - 1 : found;
}
