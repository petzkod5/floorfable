import type { RefObject } from "react";

import type { Plan } from "../../lib/plan/model.ts";
import { RISE_SECONDS } from "../../lib/plan/rise.ts";

export type Rise = { plan: Plan | null; seconds: number };
export type RiseRef = RefObject<Rise>;

export const RISEN: RiseRef = { current: { plan: null, seconds: RISE_SECONDS } };

export function notRisen(): Rise {
  return { plan: null, seconds: 0 };
}
