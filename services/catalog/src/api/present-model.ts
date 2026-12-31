import type { ProductVariant } from "../contract.ts";
import type { ModelStanding } from "../models/standing.ts";

export function presentModel(
  model: ModelStanding,
  sceneSize: ProductVariant["sceneSize"],
  imageBaseUrl: string,
): NonNullable<ProductVariant["model"]> {
  if (model.status !== "ready") {
    return { status: model.status };
  }
  const { size, shapeKey, textureKey } = model;
  return {
    status: "ready",
    shapeUrl: `${imageBaseUrl}/${shapeKey}`,
    textureUrl: `${imageBaseUrl}/${textureKey}`,
    scale: { x: sceneSize.x / size.x, y: sceneSize.y / size.y, z: sceneSize.z / size.z },
  };
}
