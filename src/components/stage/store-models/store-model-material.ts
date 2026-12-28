import type { Texture } from "three";
import { materialColor, output, positionGeometry, smoothstep, vec3, vec4 } from "three/tsl";
import type { PhysicalLightingModel } from "three/webgpu";

import { exposure } from "../effects/film-color.ts";
import { lampLight, SHADE_COLOR } from "../lamps.ts";
import { RoomSheenMaterial } from "../room-sheen-material.ts";
import { BoxLighting } from "./box-lighting.ts";
import { shadeHere } from "./piece-uniforms.ts";

export const ROUGHNESS = 0.9;
const SOFT_EDGE = 0.02;

export class StoreModelMaterial extends RoomSheenMaterial {
  constructor(map: Texture) {
    super();
    const inShade = smoothstep(shadeHere.x.sub(SOFT_EDGE), shadeHere.x, positionGeometry.y).mul(shadeHere.y);
    const lit = inShade.mul(lampLight);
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
