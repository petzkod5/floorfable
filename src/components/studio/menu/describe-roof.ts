import type { RoofShape } from "../../../lib/house/roof-plan.ts";

export const ROOF_NAMES: Record<RoofShape, string> = { gable: "Gable", hip: "Hip", flat: "Flat" };

export function describePitch(pitch: number): string {
  const degrees = (Math.atan2(pitch, 12) * 180) / Math.PI;
  return `${roundPitch(pitch)}:12, about ${Math.round(degrees)}°`;
}

export function roundPitch(pitch: number): string {
  return String(Math.round(pitch * 10) / 10);
}
