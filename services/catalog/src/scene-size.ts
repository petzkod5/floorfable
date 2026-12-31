import type { ProductVariant } from "./contract.ts";
import type { PublishedVariant } from "./types.ts";

type Sides = Pick<PublishedVariant, "widthCm" | "depthCm" | "heightCm">;

export function toSceneSize({ widthCm, depthCm, heightCm }: Sides): ProductVariant["sceneSize"] {
  return { x: toMetres(widthCm), y: toMetres(heightCm), z: toMetres(depthCm) };
}

function toMetres(cm: number): number {
  return Math.round(cm * 100) / 10_000;
}
