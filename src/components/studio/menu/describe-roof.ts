import { USUAL_ROOF } from "../../../lib/house/roof-plan.ts";
import type { RoofPlan, RoofShape } from "../../../lib/house/roof-plan.ts";

export const ROOF_NAMES: Record<RoofShape, string> = { gable: "Gable", hip: "Hip", flat: "Flat" };

export function describeRoof(roof: RoofPlan | null): string {
  const { shape, pitch } = roof ?? USUAL_ROOF;
  const words = shape === "flat" ? ROOF_NAMES.flat : `${ROOF_NAMES[shape]}, ${roundPitch(pitch)}:12`;
  return roof === null ? `${words}, a guess` : words;
}

export function describePitch(pitch: number): string {
  const degrees = (Math.atan2(pitch, 12) * 180) / Math.PI;
  return `${roundPitch(pitch)}:12, about ${Math.round(degrees)}°`;
}

export function roundPitch(pitch: number): string {
  return String(Math.round(pitch * 10) / 10);
}
