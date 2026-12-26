import { hasText } from "../has-text.ts";
import { buildPlan } from "./build.ts";
import type { RawPlan } from "./schema.ts";

const UNUSABLE = 0;
const DOUBTFUL = 1;
const GOOD = 2;
const MISPLACED_SHARE = 0.1;

export function canBeBuilt(raw: RawPlan): boolean {
  return gradeOf(raw) > UNUSABLE;
}

export function looksWrong(raw: RawPlan): boolean {
  return !hasText(raw.problem) && gradeOf(raw) < GOOD;
}

export function pickBetter(newer: RawPlan, older: RawPlan): RawPlan {
  return gradeOf(newer) >= gradeOf(older) ? newer : older;
}

function gradeOf(raw: RawPlan): number {
  try {
    return buildPlan(raw).unplaced > raw.openings.length * MISPLACED_SHARE ? DOUBTFUL : GOOD;
  } catch {
    return UNUSABLE;
  }
}
