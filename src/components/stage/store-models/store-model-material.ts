import type { Texture } from "three";
import { attribute, materialColor, output, varying, vec3, vec4 } from "three/tsl";
import type { PhysicalLightingModel } from "three/webgpu";

import { exposure } from "../effects/film-color.ts";
import { lampLight, SHADE_COLOR } from "../lamps.ts";
import { RoomSheenMaterial } from "../room-sheen-material.ts";
import { BoxLighting } from "./box-lighting.ts";
import { SHADE } from "./shades/model-shades.ts";

export const ROUGHNESS = 0.9;

export class StoreModelMaterial extends RoomSheenMaterial {
  constructor(map: Texture) {
    super();
    const lit = varying<"float">(attribute<"float">(SHADE, "float")).mul(lampLight);
    this.setValues({
      map,
      roughness: ROUGHNESS,
      metalness: 0,
      emissiveNode: vec3(...SHADE_COLOR.toArray())
        .mul(materialColor.rgb)
        .mul(lit)
        .div(exposure),
      outputNode: vec4(output.rgb, output.a.add(lit)),
    });
  }

  override setupLightingModel(): PhysicalLightingModel {
    return new BoxLighting(this.boost);
  }
}
