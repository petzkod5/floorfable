import type { PhysicalLightingModel } from "three/webgpu";

import { MeasuredMaterial } from "./indoor-light/measured-material.ts";
import { RoomSheen, sheenBoost } from "./room-sheen.ts";

export class RoomSheenMaterial extends MeasuredMaterial {
  protected readonly boost = sheenBoost.rgb;

  override setupLightingModel(): PhysicalLightingModel {
    return new RoomSheen(this.boost);
  }
}
