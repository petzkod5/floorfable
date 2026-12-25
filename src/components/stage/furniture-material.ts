import { Vector2 } from "three";
import { attribute, int, normalMap, select, uniformArray, varying } from "three/tsl";

import { FINISH_NAMES, FINISHES } from "../../lib/finishes.ts";
import type { FurnitureRelief } from "./relief/furniture-relief.ts";
import { feelRelief } from "./relief/relief-shader.ts";
import { RoomSheenMaterial } from "./room-sheen-material.ts";

const LOOKS = FINISH_NAMES.map((name) => new Vector2(FINISHES[name].roughness, FINISHES[name].metalness));

export class FurnitureMaterial extends RoomSheenMaterial {
  readonly relief: FurnitureRelief | null;

  constructor(relief: FurnitureRelief | null) {
    super();
    this.relief = relief;
    const finish = int(attribute<"float">("finish", "float"));
    const look = varying<"vec2">(uniformArray<"vec2">(LOOKS, "vec2").element(finish));
    const hasRoomToReflect = this.boost.g.greaterThan(0);
    this.setValues({
      vertexColors: true,
      roughnessNode: look.x,
      metalnessNode: select(hasRoomToReflect, look.y, 0),
    });
    if (relief) {
      const felt = feelRelief(relief, finish);
      this.setValues({ normalNode: normalMap(felt.normal).xyz, roughnessNode: look.x.mul(felt.roughness) });
    }
  }
}
