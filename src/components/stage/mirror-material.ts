import { select } from "three/tsl";

import { RoomSheenMaterial } from "./room-sheen-material.ts";

const SILVER = "#e6eaea";
const SMOOTH_ENOUGH = 0.25;

export class MirrorMaterial extends RoomSheenMaterial {
  constructor() {
    super();
    const hasRoomToReflect = this.boost.g.greaterThan(0);
    this.setValues({ color: SILVER, roughness: SMOOTH_ENOUGH, metalnessNode: select(hasRoomToReflect, 1, 0) });
  }
}
