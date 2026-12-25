import { MeshStandardNodeMaterial } from "three/webgpu";
import type { PhysicalLightingModel } from "three/webgpu";

import { RoomSheen, sheenBoost } from "./room-sheen.ts";

export class RoomSheenMaterial extends MeshStandardNodeMaterial {
  protected readonly boost = sheenBoost.rgb;

  override setupLightingModel(): PhysicalLightingModel {
    return new RoomSheen(this.boost);
  }
}
