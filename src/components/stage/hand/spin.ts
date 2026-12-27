import type { Way } from "../../../lib/plan/furniture/turn-by-room.ts";

export const DEGREE = Math.PI / 180;

const HELD_FOR = 300;
const SPEED = (90 * DEGREE) / 1000;

export class Spin {
  private way: Way | null = null;
  private turnedUntil = 0;

  toward(way: Way | null): void {
    this.way = way;
    this.turnedUntil = performance.now() + HELD_FOR;
  }

  isOn(): boolean {
    return this.way !== null;
  }

  turnedSince(now: number): number {
    if (this.way === null || now <= this.turnedUntil) {
      return 0;
    }
    const by = (now - this.turnedUntil) * SPEED;
    this.turnedUntil = now;
    return this.way === "left" ? by : -by;
  }
}
