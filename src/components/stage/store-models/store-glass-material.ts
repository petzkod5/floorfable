import { CustomBlending, OneFactor, ZeroFactor } from "three";
import { attribute, materialColor, mix, varying, vec3 } from "three/tsl";
import type { PhysicalLightingModel } from "three/webgpu";

import { exposure } from "../effects/film-color.ts";
import { GLASS_LOOK, lowAngle, MOST_OPAQUE } from "../glass-material.ts";
import { lampLight, SHADE_COLOR } from "../lamps.ts";
import { RoomSheenMaterial } from "../room-sheen-material.ts";
import { BoxLighting } from "./box-lighting.ts";
import { SHADE } from "./shades/model-shades.ts";

export const LIT_OPACITY = 0.85;

export class StoreGlassMaterial extends RoomSheenMaterial {
  constructor() {
    super();
    const low = lowAngle();
    const lit = varying<"float">(attribute<"float">(SHADE, "float")).mul(lampLight);
    this.setValues({
      ...GLASS_LOOK,
      colorNode: materialColor.mul(low.oneMinus()),
      opacityNode: mix(mix(GLASS_LOOK.opacity, MOST_OPAQUE, low), LIT_OPACITY, lit.min(1)),
      emissiveNode: vec3(...SHADE_COLOR.toArray())
        .mul(lit)
        .div(exposure),
      blending: CustomBlending,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
    });
  }

  override setupLightingModel(): PhysicalLightingModel {
    return new BoxLighting(this.boost);
  }
}
