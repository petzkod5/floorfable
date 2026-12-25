import { MeshStandardNodeMaterial } from "three/webgpu";
import type { PhysicalLightingModel } from "three/webgpu";

import { FloorLighting } from "./floor-lighting.ts";
import type { FloorMirror } from "./room-in-floor.ts";

export class ReflectingMaterial extends MeshStandardNodeMaterial {
  private mirror: FloorMirror | null = null;

  get reflects(): number {
    return this.mirror?.strongest ?? 0;
  }

  reflect(mirror: FloorMirror | null): void {
    this.mirror = mirror;
    this.needsUpdate = true;
  }

  override setupLightingModel(): PhysicalLightingModel {
    return this.mirror ? new FloorLighting(this.mirror) : super.setupLightingModel();
  }

  override customProgramCacheKey(): string {
    return `${super.customProgramCacheKey()} ${this.reflects}`;
  }
}
