import { itemAt } from "../../item-at.ts";
import { isNear, isWithin, leastDistanceToBox } from "../box.ts";
import type { Box } from "../box.ts";
import { spotBetween } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import { EDGE_STEP } from "./edge-around.ts";
import type { Outdoors } from "./outdoors.ts";
import type { Undo } from "./undo.ts";

type Solid = { box: Box; reach: number; run: number };
type Touch = { at: Spot; solids: Solid[] };
type FindTouch = (at: Spot) => Touch;
export type Edge = { spots: Spot[]; entersOutdoors: number[] };

const OUTDOORS_RUN = 0;
const OUTDOORS: Solid = {
  box: { at: { x: Infinity, z: Infinity }, along: { x: 1, z: 0 }, width: 0, depth: 0 },
  reach: 0,
  run: OUTDOORS_RUN,
};
const CLOSEST_LOOKS = 8;

export class Runs {
  private solids: Solid[] = [];
  private lastRun = OUTDOORS_RUN;
  private readonly outdoors: Outdoors | null;

  constructor(walls: Box[], reach: number, outdoors: Outdoors | null) {
    this.outdoors = outdoors;
    for (const wall of walls) {
      this.add(wall, reach);
    }
  }

  add(box: Box, reach: number): Undo {
    const before = this.solids;
    const met = new Set(this.solidsNear(box, reach).map(({ run }) => run));
    if (!met.has(OUTDOORS_RUN) && this.outdoors?.isNear(box, reach) === true) {
      met.add(OUTDOORS_RUN);
    }
    const run = met.has(OUTDOORS_RUN) ? OUTDOORS_RUN : this.startRun();
    const joined = before.map((solid) => (solid.run !== run && met.has(solid.run) ? { ...solid, run } : solid));
    this.solids = [...joined, { box, reach, run }];
    return () => {
      this.solids = before;
    };
  }

  wouldCutOff(box: Box, reach: number, { spots, entersOutdoors }: Edge): boolean {
    const near = this.solidsNear(box, reach);
    const lookAt = (at: Spot): Touch => {
      const solids = near.filter((solid) => isWithin(solid.reach, at, solid.box));
      return { at, solids: this.outdoors?.covers(at) === true ? [...solids, OUTDOORS] : solids };
    };
    const entries = new Set([
      ...near.flatMap((solid) => entriesInto(solid, spots)),
      ...(this.outdoors ? entersOutdoors : []),
    ]);
    const runsTouched = [...entries]
      .map((index) => ({ from: lookAt(itemAt(spots, index - 1)), to: lookAt(itemAt(spots, index)) }))
      .filter(({ from, to }) => !isUnbroken(from, to, lookAt))
      .map(({ to }) => itemAt(to.solids, 0).run);
    return new Set(runsTouched).size < runsTouched.length;
  }

  private startRun(): number {
    this.lastRun += 1;
    return this.lastRun;
  }

  private solidsNear(box: Box, reach: number): Solid[] {
    return this.solids.filter((solid) => isNear(box, solid.box, reach + solid.reach));
  }
}

function entriesInto({ box, reach }: Solid, spots: Spot[]): number[] {
  const entries: number[] = [];
  let wasTouching = false;
  let index = 0;
  while (index < spots.length) {
    const at = itemAt(spots, index);
    const isTouching = isWithin(reach, at, box);
    if (isTouching && !wasTouching) {
      entries.push(index);
    }
    wasTouching = isTouching;
    const stepsAway = Math.floor((leastDistanceToBox(at, box) - reach) / EDGE_STEP);
    index += Math.max(1, stepsAway);
  }
  return entries;
}

function isUnbroken(from: Touch, to: Touch, lookAt: FindTouch, looks = CLOSEST_LOOKS): boolean {
  if (from.solids.some((solid) => to.solids.includes(solid))) {
    return true;
  }
  if (from.solids.length === 0 || to.solids.length === 0 || looks === 0) {
    return false;
  }
  const middle = lookAt(spotBetween(from.at, to.at, 0.5));
  return isUnbroken(from, middle, lookAt, looks - 1) && isUnbroken(middle, to, lookAt, looks - 1);
}
