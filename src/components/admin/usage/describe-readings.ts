import type { ReadingProblem } from "../../../lib/readings.ts";
import type { EndedReadings } from "../../../lib/usage.ts";
import { describeNumber } from "../describe-number.ts";

const MINUTE = 60;

export const KIND_NAMES: Record<EndedReadings["kind"], string> = {
  search: "Searches for floors",
  floor: "Floors",
  again: "Plans read again",
};

export const PROBLEM_NAMES: Record<ReadingProblem, string> = {
  busy: "Claude was busy",
  unreachable: "Claude couldn't be reached",
  "spend-limit": "The spend limit was reached",
  misconfigured: "Something is set up wrong, such as the key",
  declined: "Claude declined",
  "too-detailed": "The plan was too detailed",
  "bad-answer": "Claude's answer couldn't be used",
  "unusable-plan": "No home could be built from the answer",
  "unreadable-picture": "The picture couldn't be opened",
  "signed-out": "The person was signed out",
  interrupted: "It was interrupted",
};

export function describeSecondLooks({ done, failed, secondLooks }: EndedReadings): string {
  return `${describeNumber(secondLooks)} of ${describeNumber(done + failed)} floors needed a second look.`;
}

export function describeSavedAnswers({ done, savedAnswers }: EndedReadings): string {
  return `${describeNumber(savedAnswers)} of ${describeNumber(done)} floors that worked used a saved answer again, which costs nothing.`;
}

export function describeSeconds(seconds: number | null): string {
  if (seconds === null) {
    return "Not known";
  }
  const whole = Math.round(seconds);
  if (whole < 1) {
    return "Under 1 s";
  }
  return whole < MINUTE ? `${whole} s` : `${Math.floor(whole / MINUTE)} min ${whole % MINUTE} s`;
}
