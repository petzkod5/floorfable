export const QUALITY_LEVELS = ["high", "low"] as const;
export const OCCLUSION_LEVELS = ["off", "low", "high"] as const;
export const FOCUS_LEVELS = ["off", "on"] as const;

export type Quality = (typeof QUALITY_LEVELS)[number];
export type OcclusionLevel = (typeof OCCLUSION_LEVELS)[number];
export type FocusLevel = (typeof FOCUS_LEVELS)[number];

export type Device = { touch: boolean; cores?: number | undefined; memory?: number | undefined };

type Clues = { chosen: Quality | null; device: Device; tooSlow: boolean };

const WEAK_CORES = 2;
const WEAK_GIGABYTES = 2;
const SLOW_FRAME_MILLISECONDS = 25;

export const FRAMES_TO_JUDGE = 40;

export function pickQuality({ chosen, device, tooSlow }: Clues): Quality {
  if (chosen) {
    return chosen;
  }
  return tooSlow || looksWeak(device) ? "low" : "high";
}

export function readLevel<Level extends string>(levels: readonly Level[], stored: string | null): Level | null {
  return levels.find((level) => level === stored) ?? null;
}

export function isTooSlow(times: number[]): boolean {
  const latest = times.slice(-FRAMES_TO_JUDGE);
  const slow = latest.filter((time) => time > SLOW_FRAME_MILLISECONDS);
  return latest.length === FRAMES_TO_JUDGE && slow.length > FRAMES_TO_JUDGE / 2;
}

function looksWeak({ touch, cores = Infinity, memory = Infinity }: Device): boolean {
  return touch || cores <= WEAK_CORES || memory <= WEAK_GIGABYTES;
}
