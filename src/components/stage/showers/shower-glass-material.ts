import { CustomBlending, OneFactor, ZeroFactor } from "three";
import { materialColor, mix } from "three/tsl";

import { GLASS_LOOK, lowAngle, MOST_OPAQUE } from "../glass-material.ts";
import { RoomSheenMaterial } from "../room-sheen-material.ts";

export class ShowerGlassMaterial extends RoomSheenMaterial {
  constructor() {
    super();
    const low = lowAngle();
    this.setValues({
      ...GLASS_LOOK,
      colorNode: materialColor.mul(low.oneMinus()),
      opacityNode: mix(GLASS_LOOK.opacity, MOST_OPAQUE, low),
      blending: CustomBlending,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
    });
  }
}

export const SHOWER_GLASS = new ShowerGlassMaterial();
