import type { FinishName } from "./finishes.ts";

export const RELIEF_NAMES = ["wood", "cloth"] as const satisfies readonly FinishName[];

export type ReliefName = (typeof RELIEF_NAMES)[number];
export type Relief = { meters: number; finest: { along: number; across: number } };

export const CLOTH_THREADS = 64;

export const RELIEFS: Record<ReliefName, Relief> = {
  wood: { meters: 0.6, finest: { along: 0.08, across: 0.008 } },
  cloth: { meters: 0.448, finest: { along: 0.014, across: 0.014 } },
};
