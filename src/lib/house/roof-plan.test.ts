import { describe, expect, it } from "vitest";

import { pitchesToChoose, roofPlanSchema, withPitch } from "./roof-plan.ts";
import type { RoofPlan } from "./roof-plan.ts";

describe("choosing a pitch", () => {
  it("still offers the pitch from the document after others were chosen and the home was opened again", () => {
    const read: RoofPlan = { shape: "gable", pitch: 7.5, ridge: null };
    const saved = roofPlanSchema.parse(structuredClone(withPitch(withPitch(read, 4), 12)));

    expect(saved.pitch).toBe(12);
    expect(pitchesToChoose(saved)).toStrictEqual([3, 4, 5, 6, 7, 7.5, 8, 9, 10, 11, 12]);
  });
});
