import { itemAt } from "./item-at.ts";

export type Pace = { step: number; tried: { from: number; time: number } | null; isSettled: boolean };

const SLOWEST_SMOOTH_FRAME = 18.5;
const GOAL = 13;
const WORTHWHILE = 0.9;
const LONGEST_FRAME = 250;
const FRAMES_TO_JUDGE = 24;
const FEWEST_FRAMES = 5;
const PATIENCE = 800;
const HICCUPS_FORGIVEN = 3;

export function atFullPace(): Pace {
  return { step: 0, tried: null, isSettled: false };
}

export function typicalFrame(times: number[]): number | null {
  const counted = times.map((time) => Math.min(time, LONGEST_FRAME));
  const isLongEnough = counted.length >= FEWEST_FRAMES && sumOf(counted) >= PATIENCE;
  if (!isLongEnough && counted.length < FRAMES_TO_JUDGE) {
    return null;
  }
  const forgiven = Math.min(HICCUPS_FORGIVEN, Math.floor(counted.length / 4));
  const usual = counted.toSorted((first, second) => first - second).slice(0, counted.length - forgiven);
  return sumOf(usual) / usual.length;
}

function sumOf(times: number[]): number {
  return times.reduce((sum, time) => sum + time, 0);
}

export function adjustPace(pace: Pace, time: number, loads: number[]): Pace {
  const { step, tried, isSettled } = pace;
  const last = loads.length - 1;
  if (isSettled) {
    return pace;
  }
  if (tried && time > tried.time * WORTHWHILE) {
    return step === last ? { step: tried.from, tried: null, isSettled: true } : { ...pace, step: last };
  }
  if (time <= SLOWEST_SMOOTH_FRAME || step === last) {
    return { ...pace, tried: null };
  }
  return { step: findStep(step, time, loads), tried: { from: step, time }, isSettled };
}

function findStep(step: number, time: number, loads: number[]): number {
  const affordable = (itemAt(loads, step) * GOAL) / time;
  const found = loads.findIndex((load, index) => index > step && load <= affordable);
  return found === -1 ? loads.length - 1 : found;
}
