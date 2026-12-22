import { describe, expect, it } from "vitest";

import { itemAt } from "./item-at.ts";
import { adjustPace, atFullPace, typicalFrame } from "./pace.ts";
import type { Pace } from "./pace.ts";
import { LAST_STEP, loadAt, MOVING_PICTURES } from "./pixel-budget.ts";

const REFRESH = 1000 / 60;
const view = { width: 1920, height: 1080 };
const loads = MOVING_PICTURES.map((_, step) => loadAt(step, view, 1));
const frames = (time: number, count = 30) => Array.from({ length: count }, () => time);

type Machine = { fullFrame: number; overhead?: number; refresh?: number };

function shownTime({ fullFrame, overhead = 2, refresh = REFRESH }: Machine, step: number): number {
  const drawing = overhead + (fullFrame * itemAt(loads, step)) / itemAt(loads, 0);
  return Math.ceil(drawing / refresh) * refresh;
}

function settleOn(machine: Machine): Pace {
  let pace = atFullPace();
  for (let round = 0; round < 10; round++) {
    pace = adjustPace(pace, shownTime(machine, pace.step), loads);
  }
  return pace;
}

describe("adjustPace", () => {
  it("leaves a fast machine alone", () => {
    expect(settleOn({ fullFrame: 8 })).toStrictEqual(atFullPace());
  });

  it.each([16, 20, 30, 45, 70])("reaches 60 frames a second when a full frame takes %i ms", (fullFrame) => {
    const { step } = settleOn({ fullFrame });

    expect(step).toBeGreaterThan(0);
    expect(shownTime({ fullFrame }, step)).toBeCloseTo(REFRESH, 3);
  });

  it("gives up as little as it can", () => {
    expect(settleOn({ fullFrame: 20 }).step).toBeLessThan(settleOn({ fullFrame: 70 }).step);
  });

  it("goes back when a plainer picture is no quicker, as on a 50 or 30 Hz screen", () => {
    for (const rate of [50, 30]) {
      const pace = settleOn({ fullFrame: 5, refresh: 1000 / rate });

      expect(pace.step).toBe(0);
      expect(pace.isSettled).toBe(true);
    }
  });

  it("stays with the plainest picture when that helps but isn't enough", () => {
    expect(settleOn({ fullFrame: 400 }).step).toBe(LAST_STEP);
  });
});

describe("typicalFrame", () => {
  it("waits for enough frames, but not for long on a slow machine", () => {
    expect(typicalFrame(frames(16, 23))).toBeNull();
    expect(typicalFrame(frames(16, 24))).toBeCloseTo(16);
    expect(typicalFrame(frames(100, 7))).toBeNull();
    expect(typicalFrame(frames(100, 8))).toBeCloseTo(100);
    expect(typicalFrame(frames(600, 5))).toBe(250);
  });

  it("forgives a few hiccups, but not steady stutter", () => {
    expect(typicalFrame([...frames(300, 3), ...frames(16, 27)])).toBeCloseTo(16);
    expect(typicalFrame([...frames(16, 9), 900])).toBeNull();
    expect(typicalFrame([...frames(33, 10), ...frames(16, 20)])).toBeGreaterThan(18.5);
  });
});
