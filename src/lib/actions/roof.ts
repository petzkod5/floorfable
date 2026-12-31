import { z } from "zod";

import { withContent } from "../home/home.ts";
import type { Home } from "../home/home.ts";
import { roofPlanSchema, USUAL_ROOF, withPitch } from "../house/roof-plan.ts";
import type { RoofPlan } from "../house/roof-plan.ts";
import { defineHomeChange } from "./action.ts";
import type { HomeOutcome } from "./action.ts";

const { shape, pitch, ridge } = roofPlanSchema.shape;

const roofInput = z
  .strictObject({
    shape: shape.optional().describe("gable, hip or flat."),
    pitch: pitch
      .optional()
      .describe("How steep it is: how far it rises over a run of 12, so 6 means 6 in 12. A flat roof ignores it."),
    ridge: ridge
      .optional()
      .describe(
        "Which way the ridge of a gable roof runs on the plan: across is side to side, down is front to back, and null lets the app choose.",
      ),
  })
  .refine((wanted) => Object.values(wanted).some((value) => value !== undefined), "Give a shape, a pitch or a ridge.");

export const ROOF_ACTIONS = {
  "change-roof": defineHomeChange(
    {
      description: "Changes the shape of the roof, how steep it is or which way its ridge runs. The rest stays.",
      input: roofInput,
    },
    changeRoof,
  ),
};

function changeRoof(home: Home, wanted: z.infer<typeof roofInput>): HomeOutcome {
  const before = home.roof ?? USUAL_ROOF;
  const steepness = wanted.pitch ?? before.pitch;
  const reshaped = {
    ...before,
    shape: wanted.shape ?? before.shape,
    ridge: wanted.ridge === undefined ? before.ridge : wanted.ridge,
  };
  const roof = steepness === before.pitch ? reshaped : withPitch(reshaped, steepness);
  const isSame = roof.shape === before.shape && roof.pitch === before.pitch && roof.ridge === before.ridge;
  return {
    refusal: null,
    home: isSame ? home : withContent(home, { ...home, roof }),
    change: { words: describeRoofChange(before, roof), storey: null, ids: [] },
  };
}

function describeRoofChange(before: RoofPlan, after: RoofPlan): string {
  if (after.shape !== before.shape) {
    return "changed the shape of the roof";
  }
  return after.pitch === before.pitch ? "changed which way the ridge runs" : "changed how steep the roof is";
}
