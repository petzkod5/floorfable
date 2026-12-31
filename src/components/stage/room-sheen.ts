import { Color } from "three";
import { max, metalness, mix, roughness, uniform, vec3 } from "three/tsl";
import type { Node, NodeBuilder } from "three/webgpu";

import { MeasuredLighting } from "./indoor-light/measured-lighting.ts";

export const sheenBoost = uniform(new Color(0, 0, 0));

export class RoomSheen extends MeasuredLighting {
  override indirectSpecular(builder: NodeBuilder): void {
    const { context } = builder;
    if (hasRadiance(context)) {
      const polish = max(metalness, roughness.oneMinus());
      context.radiance.mulAssign(mix(vec3(1), sheenBoost.rgb, polish));
    }
    super.indirectSpecular(builder);
  }
}

function hasRadiance(context: unknown): context is { radiance: Node<"vec3"> } {
  return typeof context === "object" && context !== null && "radiance" in context;
}
