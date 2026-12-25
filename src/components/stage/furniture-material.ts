import { Vector2 } from "three";
import { attribute, float, int, normalMap, output, select, uniformArray, varying, vec3, vec4 } from "three/tsl";

import { FINISH_NAMES, FINISHES } from "../../lib/finishes.ts";
import { exposure } from "./effects/film-color.ts";
import { LAMPSHADE, lampLight, SHADE_COLOR } from "./lamps.ts";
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
    const lit = varying<"float">(select(finish.equal(LAMPSHADE), float(1), float(0))).mul(lampLight);
    const hasRoomToReflect = this.boost.g.greaterThan(0);
    this.setValues({
      vertexColors: true,
      roughnessNode: look.x,
      metalnessNode: select(hasRoomToReflect, look.y, 0),
      emissiveNode: vec3(...SHADE_COLOR.toArray())
        .mul(lit)
        .div(exposure),
      outputNode: vec4(output.rgb, output.a.add(lit)),
    });
    if (relief) {
      const felt = feelRelief(relief, finish);
      this.setValues({ normalNode: normalMap(felt.normal).xyz, roughnessNode: look.x.mul(felt.roughness) });
    }
  }
}
