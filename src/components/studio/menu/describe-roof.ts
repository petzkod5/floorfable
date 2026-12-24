import { USUAL_ROOF } from "../../../lib/house/roof-plan.ts";
import type { RoofPlan, RoofShape } from "../../../lib/house/roof-plan.ts";

export const ROOF_NAMES: Record<RoofShape, string> = { gable: "Gable", hip: "Hip", flat: "Flat" };

export function describeRoof(roof: RoofPlan | null): string {
  const { shape, pitch } = roof ?? USUAL_ROOF;
  const words = shape === "flat" ? ROOF_NAMES.flat : `${ROOF_NAMES[shape]}, ${pitch}:12`;
  return roof === null ? `${words}, a guess` : words;
}
