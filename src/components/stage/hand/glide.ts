import type { Place } from "../../../lib/plan/furniture/arrange.ts";
import type { Gaze } from "../../../lib/plan/furniture/place-ahead.ts";
import { distance, spotBetween } from "../../../lib/plan/geometry.ts";
import { prefersStillness } from "../prefers-stillness.ts";

const LASTS = 150;
const STEADY_HAND = 0.01;
const STEADY_FEET = 0.02;

export class Glide {
  private readonly start: Place;
  private readonly isHanging: boolean;
  private takenWith: Gaze | null = null;
  private leftAt: number | null = null;

  constructor(start: Place, isHanging: boolean) {
    this.start = start;
    this.isHanging = isHanging;
  }

  toward({ at, angle }: Place, gaze: Gaze, turnedTo: number): Place {
    this.takenWith ??= gaze;
    if (this.leftAt === null && isStill(this.takenWith, gaze)) {
      return { at: this.start.at, angle: this.isHanging ? this.start.angle : turnedTo };
    }
    this.leftAt ??= performance.now();
    const left = 1 - this.shareDone();
    return { at: left === 0 ? at : spotBetween(at, this.start.at, left * left), angle };
  }

  isUnderway(): boolean {
    return this.leftAt !== null && this.shareDone() < 1;
  }

  private shareDone(): number {
    const since = performance.now() - (this.leftAt ?? Infinity);
    return prefersStillness() ? 1 : Math.min(1, since / LASTS);
  }
}

function isStill(before: Gaze, now: Gaze): boolean {
  return (
    distance(before.person, now.person) < STEADY_FEET &&
    Math.hypot(now.heading - before.heading, now.pitch - before.pitch) < STEADY_HAND
  );
}
