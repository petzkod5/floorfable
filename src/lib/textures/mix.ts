export function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

export function rampBetween(low: number, high: number, value: number): number {
  const share = Math.min(Math.max((value - low) / (high - low), 0), 1);
  return share * share * (3 - 2 * share);
}
