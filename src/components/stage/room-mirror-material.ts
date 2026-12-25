import { mix, output, uniform, vec4 } from "three/tsl";

import { MirrorMaterial } from "./mirror-material.ts";
import { mirroredLight } from "./reflections/room-on-wall.ts";
import type { RoomOnWall } from "./reflections/room-on-wall.ts";

export class RoomMirrorMaterial extends MirrorMaterial {
  constructor(room: RoomOnWall) {
    super();
    const shown = mirroredLight(room).mul(uniform(this.color));
    this.outputNode = vec4(mix(output.rgb, shown, room.strength), output.a);
  }
}
