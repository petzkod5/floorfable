import type { Job } from "./catalog-client.ts";
import { MAX_STRETCH, stretchBetween } from "./fit-size.ts";
import type { Vector } from "./mesh/vector.ts";

export function warnAboutOtherOptions(size: Vector, sizes: Job["sizes"]): string[] {
  const different = sizes.filter(({ sceneSize }) => stretchBetween(size, sceneSize) > MAX_STRETCH);
  return different.length === 0
    ? []
    : [`${different.length} of its ${sizes.length} options have other proportions than the one it was fitted to.`];
}
