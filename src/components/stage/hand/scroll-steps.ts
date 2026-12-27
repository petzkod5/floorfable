import type { Way } from "../../../lib/plan/furniture/turn-by-room.ts";

type Scroll = Pick<WheelEvent, "deltaX" | "deltaY" | "deltaMode" | "timeStamp">;

const ONE_STEP = 100;
const LEAST_FOR_A_CLICK = 50;
const REST_BEFORE_A_CLICK = 40;

export class ScrollSteps {
  private left = 0;
  private lastAt = -Infinity;

  take(scroll: Scroll): { way: Way; count: number } {
    const delta = scroll.deltaY === 0 ? scroll.deltaX : scroll.deltaY;
    const way = delta < 0 ? "left" : "right";
    const isClick = this.isClickOfWheel(scroll, Math.abs(delta));
    this.lastAt = scroll.timeStamp;
    if (isClick) {
      this.left = 0;
      return { way, count: Math.max(1, Math.trunc(Math.abs(delta) / ONE_STEP)) };
    }
    this.left = delta + (Math.sign(delta) === Math.sign(this.left) ? this.left : 0);
    const count = Math.trunc(Math.abs(this.left) / ONE_STEP);
    this.left -= Math.sign(delta) * count * ONE_STEP;
    return { way, count };
  }

  private isClickOfWheel({ deltaMode, timeStamp }: Scroll, amount: number): boolean {
    const isAlone = timeStamp - this.lastAt > REST_BEFORE_A_CLICK;
    return deltaMode !== WheelEvent.DOM_DELTA_PIXEL || (isAlone && amount >= LEAST_FOR_A_CLICK);
  }
}
