import type { NodeBuilder } from "three/webgpu";

import { MeasuredLighting } from "../indoor-light/measured-lighting.ts";
import { addReflection } from "./floor-shader.ts";
import type { LightOnFloor } from "./floor-shader.ts";
import type { FloorMirror } from "./room-in-floor.ts";

export class FloorLighting extends MeasuredLighting {
  private readonly mirror: FloorMirror;

  constructor(mirror: FloorMirror) {
    super();
    this.mirror = mirror;
  }

  override indirect(builder: NodeBuilder): void {
    super.indirect(builder);
    const { context } = builder;
    if (hasLight(context)) {
      addReflection(this.mirror, context.reflectedLight);
    }
  }
}

function hasLight(context: unknown): context is { reflectedLight: LightOnFloor } {
  return typeof context === "object" && context !== null && "reflectedLight" in context;
}
