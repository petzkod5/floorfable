import { itemAt } from "./item-at.ts";

export type Pace = {
  step: number;
  tried: { from: number; time: number } | null;
  isSuspect: boolean;
  settledFor: number | null;
};

const SLOWEST_SMOOTH_FRAME = 17.8;
const GOAL = 13;
const WORTHWHILE = 0.9;
const MUCH_DIFFERENT = 1.4;
const LONGEST_FRAME = 250;
const FRAMES_TO_JUDGE = 24;
const FEWEST_FRAMES = 5;
const PATIENCE = 800;
const LONGEST_HICCUP = 2;
const STRUGGLING = 2;

export function atFullPace(): Pace {
  return { step: 0, tried: null, isSuspect: false, settledFor: null };
}

export function typicalFrame(times: number[]): number | null {
  const counted = times.map((time) => Math.min(time, LONGEST_FRAME));
  const isLongEnough = counted.length >= FEWEST_FRAMES && sumOf(counted) >= PATIENCE;
  if (!isLongEnough && counted.length < FRAMES_TO_JUDGE) {
    return null;
  }
  const sorted = counted.toSorted((first, second) => first - second);
  const middle = itemAt(sorted, Math.floor(sorted.length / 2));
  return sumOf(counted.map((time) => Math.min(time, middle * LONGEST_HICCUP))) / counted.length;
}

function sumOf(times: number[]): number {
  return times.reduce((sum, time) => sum + time, 0);
}

export function adjustPace(pace: Pace, time: number, loads: number[]): Pace {
  if (isAccepted(pace, time)) {
    return { ...pace, tried: null, isSuspect: false };
  }
  if (!pace.isSuspect) {
    return { ...pace, isSuspect: true };
  }
  const last = loads.length - 1;
  if (pace.tried && time > pace.tried.time * WORTHWHILE) {
    return giveUpOn(pace, pace.tried, last);
  }
  if (pace.step === last) {
    return { ...pace, tried: null };
  }
  return { ...atFullPace(), step: findStep(pace.step, time, loads), tried: { from: pace.step, time } };
}

export function isStruggling({ step, tried }: Pace): boolean {
  return step >= STRUGGLING && tried === null;
}

function isAccepted({ settledFor }: Pace, time: number): boolean {
  const isAsSettled = settledFor !== null && Math.max(time / settledFor, settledFor / time) <= MUCH_DIFFERENT;
  return isAsSettled || time <= SLOWEST_SMOOTH_FRAME;
}

function giveUpOn(pace: Pace, { from, time }: { from: number; time: number }, last: number): Pace {
  return pace.step === last
    ? { ...atFullPace(), step: from, settledFor: time }
    : { ...pace, step: last, isSuspect: false };
}

function findStep(step: number, time: number, loads: number[]): number {
  const affordable = (itemAt(loads, step) * GOAL) / time;
  const found = loads.findIndex((load, index) => index > step && load <= affordable);
  return found === -1 ? loads.length - 1 : found;
}
