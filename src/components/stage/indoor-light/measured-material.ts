import { MeshStandardNodeMaterial } from "three/webgpu";
import type { PhysicalLightingModel } from "three/webgpu";

import { readsAtlas } from "./light-atlas.ts";
import { MeasuredLighting } from "./measured-lighting.ts";

export class MeasuredMaterial extends MeshStandardNodeMaterial {
  protected readonly Lighting: typeof MeasuredLighting = MeasuredLighting;

  override setupLightingModel(): PhysicalLightingModel {
    return new this.Lighting();
  }

  override customProgramCacheKey(): string {
    return `${super.customProgramCacheKey()} ${readsAtlas()}`;
  }
}
