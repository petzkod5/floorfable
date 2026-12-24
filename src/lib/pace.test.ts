import { describe, expect, it } from "vitest";

import { itemAt } from "./item-at.ts";
import { adjustPace, atFullPace } from "./pace.ts";
import type { Pace } from "./pace.ts";
import { loadAt, MOVING_PICTURES } from "./pixel-budget.ts";

const REFRESH = 1000 / 60;
const view = { width: 1920, height: 1080 };
const loads = MOVING_PICTURES.map((_, step) => loadAt(step, view, 1));

type Machine = { fullFrame: number; overhead?: number; refresh?: number };

function shownTime({ fullFrame, overhead = 2, refresh = REFRESH }: Machine, step: number): number {
  const drawing = overhead + (fullFrame * itemAt(loads, step)) / itemAt(loads, 0);
  return Math.ceil(drawing / refresh) * refresh;
}

function settleOn(machine: Machine, from = atFullPace()): Pace {
  let pace = from;
  for (let round = 0; round < 20; round++) {
    pace = adjustPace(pace, shownTime(machine, pace.step), loads);
  }
  return pace;
}

describe("adjustPace", () => {
  it("leaves a fast machine alone", () => {
    expect(settleOn({ fullFrame: 8 })).toStrictEqual(atFullPace());
  });

  it.each([20, 70])("reaches 60 frames a second when a full frame takes %i ms", (fullFrame) => {
    const { step } = settleOn({ fullFrame });

    expect(step).toBeGreaterThan(0);
    expect(shownTime({ fullFrame }, step)).toBeCloseTo(REFRESH, 3);
  });

  it("goes back when a plainer picture is no quicker, as on a 50 or 30 Hz screen", () => {
    for (const rate of [50, 30]) {
      const pace = settleOn({ fullFrame: 5, refresh: 1000 / rate });

      expect(pace.step).toBe(0);
      expect(pace.settledFor).toHaveLength(1);
      expect(pace.settledFor[0]).toBeCloseTo(1000 / rate);
    }
  });

  it("doesn't keep trying when frames go back and forth between two slow times", () => {
    let pace = atFullPace();
    for (let round = 0; round < 5; round++) {
      pace = settleOn({ fullFrame: 5, refresh: 22 }, settleOn({ fullFrame: 5, refresh: 40 }, pace));
    }

    expect(pace.step).toBe(0);
    expect(pace.settledFor).toHaveLength(2);
  });
});
