import { CustomBlending, ZeroFactor } from "three";
import { materialColor, mix, normalView, positionViewDirection } from "three/tsl";
import type { Node } from "three/webgpu";

import { RoomSheenMaterial } from "./room-sheen-material.ts";

const OPACITY = 0.12;
const MOST_OPAQUE = 0.8;

export class GlassMaterial extends RoomSheenMaterial {
  constructor() {
    super();
    const low = lowAngle();
    this.setValues({
      color: "#a9d3e0",
      colorNode: materialColor.mul(low.oneMinus()),
      transparent: true,
      opacity: OPACITY,
      opacityNode: mix(OPACITY, MOST_OPAQUE, low),
      roughness: 0.1,
      depthWrite: false,
      blending: CustomBlending,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: ZeroFactor,
    });
  }
}

export function lowAngle(): Node<"float"> {
  return normalView.dot(positionViewDirection).abs().min(1).oneMinus().pow(5);
}
