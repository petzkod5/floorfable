import { Color } from "three";
import type { Texture } from "three";
import { luminance, normalMap, output, reference, texture as pictureNode, uniform, uv, vec4 } from "three/tsl";
import type { Node } from "three/webgpu";

import type { Surface } from "../../lib/materials.ts";
import { exposure, USUAL_EXPOSURE } from "./effects/film-color.ts";
import { ReflectingMaterial } from "./reflections/reflecting-material.ts";
import { samplePlain, sampleVaried } from "./surface-shader.ts";

type Pictures = { color: Texture; normal: Texture; roughness: Texture; averageRoughness: number };

const GLARE_HIDDEN = 0.25;

export class SurfaceMaterial extends ReflectingMaterial {
  averageRoughness = 1;
  readonly plain = new Color();
  glows = false;
  readonly isOutdoors: boolean;
  private readonly pictures;

  constructor(pictures: Pictures, { meters, variety, isOutdoors = false }: Surface, at: Node<"vec2"> = uv()) {
    super();
    this.isOutdoors = isOutdoors;
    this.pictures = {
      color: pictureNode(pictures.color),
      normal: pictureNode(pictures.normal),
      roughness: pictureNode(pictures.roughness),
    };
    const spot = at.div(meters).toVar();
    const sample = variety === undefined ? samplePlain(spot) : sampleVaried(spot, variety);
    this.setValues({
      colorNode: vec4(uniform(this.color), 1).mul(sample(this.pictures.color)),
      normalNode: normalMap(sample(this.pictures.normal).xyz).xyz,
      roughnessNode: reference("roughness", "float", this).mul(sample(this.pictures.roughness).g),
    });
    if (isOutdoors) {
      this.outputNode = vec4(output.rgb.div(exposure), output.a);
    }
    this.show(pictures);
  }

  hideGlare(): void {
    const longer = exposure.sub(USUAL_EXPOSURE);
    const glare = luminance(output.rgb).mul(exposure).mul(longer).mul(GLARE_HIDDEN);
    this.outputNode = vec4(output.rgb.div(glare.add(1)), output.a);
  }

  show({ color, normal, roughness, averageRoughness }: Pictures): void {
    this.map = color;
    this.normalMap = normal;
    this.roughnessMap = roughness;
    this.averageRoughness = averageRoughness;
    this.pictures.color.value = color;
    this.pictures.normal.value = normal;
    this.pictures.roughness.value = roughness;
  }
}
