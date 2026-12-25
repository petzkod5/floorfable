import type { Texture } from "three";
import { normalMap, uniform, uv, vec4 } from "three/tsl";
import type { Node } from "three/webgpu";

import type { Surface } from "../../lib/materials.ts";
import { ReflectingMaterial } from "./reflections/reflecting-material.ts";
import { pictureNode, samplePlain, sampleVaried } from "./surface-shader.ts";

type Pictures = { color: Texture; normal: Texture };

export class SurfaceMaterial extends ReflectingMaterial {
  private readonly pictures;

  constructor({ color, normal }: Pictures, { meters, variety }: Surface, at: Node<"vec2"> = uv()) {
    super();
    this.pictures = { color: pictureNode(color), normal: pictureNode(normal) };
    const spot = at.div(meters).toVar();
    const sample = variety === undefined ? samplePlain(spot) : sampleVaried(spot, variety);
    this.setValues({
      colorNode: vec4(uniform(this.color), 1).mul(sample(this.pictures.color)),
      normalNode: normalMap(sample(this.pictures.normal).xyz).xyz,
    });
    this.show({ color, normal });
  }

  show({ color, normal }: Pictures): void {
    this.map = color;
    this.normalMap = normal;
    this.pictures.color.value = color;
    this.pictures.normal.value = normal;
  }
}
