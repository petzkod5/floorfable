import { DoubleSide, Matrix4, Vector2, Vector3 } from "three";
import { uniform } from "three/tsl";
import { NodeMaterial } from "three/webgpu";

import { domeColor, domeCorner, hazeColor } from "./sky-shaders.ts";
import type { SkyInputs, SkySource } from "./sky-shaders.ts";

export class SkyMaterial extends NodeMaterial {
  readonly source: SkySource;

  constructor(source: SkySource) {
    super();
    this.source = source;
    this.fog = false;
  }
}

export function createDome(source: SkySource): SkyMaterial {
  const material = new SkyMaterial(source);
  material.side = DoubleSide;
  material.vertexNode = domeCorner();
  material.fragmentNode = domeColor(source);
  return material;
}

export function createHaze(source: SkySource): SkyMaterial {
  const material = new SkyMaterial(source);
  material.setValues({ transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  material.fragmentNode = hazeColor(source);
  return material;
}

export function createSkyInputs(): SkyInputs {
  return {
    sun: uniform(new Vector3(0, 1, 0)),
    sunColumn: uniform(0),
    frame: uniform(new Matrix4()),
    exposure: uniform(new Vector3()),
    disc: uniform(new Vector3()),
    flatSky: uniform(new Vector3()),
    night: uniform(0),
    shown: uniform(0),
    fade: uniform(new Vector2()),
  };
}
