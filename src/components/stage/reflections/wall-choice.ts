import { MathUtils } from "three";

import { FARTHEST, isSamePlane } from "./walls-in-view.ts";
import type { WallInView } from "./walls-in-view.ts";

const CLEARLY_LARGER = 1.5;
const FADE_SECONDS = 0.25;
const LONGEST_FRAME = 1 / 30;
const FADES_FROM = 6.5;
const TOO_SMALL = 0.0005;
const LARGE_ENOUGH = 0.004;

export class WallChoice {
  wall: WallInView | null = null;
  strength = 0;

  follow(walls: WallInView[], delta: number): { isSettled: boolean } {
    const [largest = null] = walls.toSorted((first, second) => second.size - first.size);
    const kept = walls.find(({ plane }) => this.wall !== null && isSamePlane(plane, this.wall.plane));
    if (!kept) {
      this.strength = 0;
    }
    this.wall = kept ?? largest;
    if (!this.wall) {
      return { isSettled: true };
    }
    const isOutgrown = largest !== null && largest.size > this.wall.size * CLEARLY_LARGER;
    const goal = isOutgrown ? 0 : strengthOf(this.wall);
    const step = Math.min(delta, LONGEST_FRAME) / FADE_SECONDS;
    this.strength += MathUtils.clamp(goal - this.strength, -step, step);
    if (isOutgrown && this.strength === 0) {
      this.wall = largest;
      return { isSettled: false };
    }
    return { isSettled: this.strength === goal };
  }
}

function strengthOf({ size, distance }: WallInView): number {
  return (
    MathUtils.smoothstep(size, TOO_SMALL, LARGE_ENOUGH) * (1 - MathUtils.smoothstep(distance, FADES_FROM, FARTHEST))
  );
}
