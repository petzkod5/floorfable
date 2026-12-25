import { CustomBlending, ZeroFactor } from "three";
import { materialColor, mix, normalView, positionViewDirection } from "three/tsl";

import { RoomSheenMaterial } from "./room-sheen-material.ts";

const OPACITY = 0.25;
const MOST_OPAQUE = 0.8;

export class GlassMaterial extends RoomSheenMaterial {
  constructor() {
    super();
    const lowAngle = normalView.dot(positionViewDirection).abs().min(1).oneMinus().pow(5);
    this.setValues({
      color: "#a9d3e0",
      colorNode: materialColor.mul(lowAngle.oneMinus()),
      transparent: true,
      opacity: OPACITY,
      opacityNode: mix(OPACITY, MOST_OPAQUE, lowAngle),
      roughness: 0.1,
      depthWrite: false,
      blending: CustomBlending,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: ZeroFactor,
    });
  }
}
