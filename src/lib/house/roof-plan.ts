import { z } from "zod";

export const ROOF_SHAPES = ["gable", "hip", "flat"] as const;
const RIDGES = ["across", "down"] as const;
const WHOLE_PITCHES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const pitchSchema = z.number().min(0).max(24);

export const roofPlanSchema = z.object({
  shape: z.enum(ROOF_SHAPES),
  pitch: pitchSchema,
  unusualPitch: pitchSchema.optional(),
  ridge: z.enum(RIDGES).nullable(),
});

export type RoofPlan = z.infer<typeof roofPlanSchema>;
export type RoofShape = RoofPlan["shape"];

export const USUAL_ROOF: RoofPlan = { shape: "gable", pitch: 6, ridge: null };

export function pitchesToChoose({ pitch, unusualPitch = pitch }: RoofPlan): number[] {
  return [...new Set([...WHOLE_PITCHES, pitch, unusualPitch])].toSorted((first, second) => first - second);
}

export function withPitch(roof: RoofPlan, pitch: number): RoofPlan {
  const isUnusual = !WHOLE_PITCHES.includes(roof.pitch);
  return { ...roof, pitch, ...(isUnusual && { unusualPitch: roof.pitch }) };
}
