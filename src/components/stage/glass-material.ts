import { CustomBlending, ZeroFactor } from "three";
import { materialColor, mix, normalView, positionViewDirection } from "three/tsl";
import type { Node } from "three/webgpu";

import { RoomSheenMaterial } from "./room-sheen-material.ts";

export const GLASS_LOOK = { color: "#a9d3e0", transparent: true, opacity: 0.12, roughness: 0.1, depthWrite: false };
export const MOST_OPAQUE = 0.8;

export class GlassMaterial extends RoomSheenMaterial {
  constructor() {
    super();
    const low = lowAngle();
    this.setValues({
      ...GLASS_LOOK,
      colorNode: materialColor.mul(low.oneMinus()),
      opacityNode: mix(GLASS_LOOK.opacity, MOST_OPAQUE, low),
      blending: CustomBlending,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: ZeroFactor,
    });
  }
}

export function lowAngle(): Node<"float"> {
  return normalView.dot(positionViewDirection).abs().min(1).oneMinus().pow(5);
}
