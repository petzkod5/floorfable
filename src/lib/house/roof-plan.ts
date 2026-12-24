import { z } from "zod";

export const ROOF_SHAPES = ["gable", "hip", "flat"] as const;
export const RIDGES = ["across", "down"] as const;

export const roofPlanSchema = z.object({
  shape: z.enum(ROOF_SHAPES),
  pitch: z.number().min(0).max(24),
  ridge: z.enum(RIDGES).nullable(),
});

export type RoofPlan = z.infer<typeof roofPlanSchema>;
export type RoofShape = RoofPlan["shape"];

export const USUAL_ROOF: RoofPlan = { shape: "gable", pitch: 6, ridge: null };
