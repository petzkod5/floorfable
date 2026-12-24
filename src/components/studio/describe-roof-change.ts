import { USUAL_ROOF } from "../../lib/house/roof-plan.ts";
import type { RoofPlan } from "../../lib/house/roof-plan.ts";

export function describeRoofChange(before: RoofPlan | null, after: RoofPlan): string {
  const { shape, pitch } = before ?? USUAL_ROOF;
  if (after.shape !== shape) {
    return "changed the shape of the roof";
  }
  return after.pitch === pitch ? "changed which way the ridge runs" : "changed how steep the roof is";
}
