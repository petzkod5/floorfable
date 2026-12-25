import { select } from "three/tsl";

import { RoomSheenMaterial } from "./room-sheen-material.ts";

const SILVER = "#e6eaea";

export class MirrorMaterial extends RoomSheenMaterial {
  constructor() {
    super();
    const hasRoomToReflect = this.boost.g.greaterThan(0);
    this.setValues({ color: SILVER, roughness: 0.03, metalnessNode: select(hasRoomToReflect, 1, 0) });
  }
}
