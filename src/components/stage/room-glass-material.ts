import { mix, output, vec4 } from "three/tsl";

import { GlassMaterial, lowAngle } from "./glass-material.ts";
import { mirroredLight } from "./reflections/room-on-wall.ts";
import type { RoomOnWall } from "./reflections/room-on-wall.ts";

const FACING_REFLECTS = 0.08;

export class RoomGlassMaterial extends GlassMaterial {
  constructor(room: RoomOnWall) {
    super();
    const share = mix(FACING_REFLECTS, 1, lowAngle()).mul(room.strength).mul(room.darkness).toVar();
    const shown = mirroredLight(room).mul(share).div(output.a);
    this.outputNode = vec4(output.rgb.mul(share.oneMinus()).add(shown), output.a);
  }
}
