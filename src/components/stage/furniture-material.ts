import { Vector2 } from "three";
import { attribute, int, select, uniformArray, varying } from "three/tsl";

import { FINISH_NAMES, FINISHES } from "../../lib/finishes.ts";
import { RoomSheenMaterial } from "./room-sheen-material.ts";

const LOOKS = FINISH_NAMES.map((name) => new Vector2(FINISHES[name].roughness, FINISHES[name].metalness));

export class FurnitureMaterial extends RoomSheenMaterial {
  constructor() {
    super();
    const finish = int(attribute<"float">("finish", "float"));
    const look = varying<"vec2">(uniformArray<"vec2">(LOOKS, "vec2").element(finish));
    const hasRoomToReflect = this.boost.g.greaterThan(0);
    this.setValues({
      vertexColors: true,
      roughnessNode: look.x,
      metalnessNode: select(hasRoomToReflect, look.y, 0),
    });
  }
}
