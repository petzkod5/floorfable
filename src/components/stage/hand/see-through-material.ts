import { Color } from "three";
import { attribute, mix, uniform } from "three/tsl";
import { MeshBasicNodeMaterial } from "three/webgpu";

import { MeasuredMaterial } from "../indoor-light/measured-material.ts";
import type { Verdict } from "../plan/take-hold.ts";
import { GOOD, REFUSED } from "../stage-colors.ts";

const SOLID = 0.6;
const TINT = 0.4;
const TINTS: Record<Verdict, Color> = { good: new Color(GOOD), refused: new Color(REFUSED) };

export class SeeThroughMaterial extends MeasuredMaterial {
  private readonly tint = uniform(TINTS.good.clone());

  constructor() {
    super();
    this.setValues({ roughness: 0.9, transparent: true, opacity: SOLID, depthWrite: false });
    this.colorNode = mix(attribute<"vec3">("color", "vec3"), this.tint, TINT);
  }

  show(verdict: Verdict): void {
    this.tint.value.copy(TINTS[verdict]);
  }
}

export function nearestFacesOnly(): MeshBasicNodeMaterial {
  const material = new MeshBasicNodeMaterial();
  material.setValues({ transparent: true, colorWrite: false, polygonOffset: true });
  material.setValues({ polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  return material;
}
