import { Light, Mesh } from "three";
import type { Material, Scene } from "three";

import { MARKS_LAST } from "../draw-order.ts";

export function nameShaders(scene: Scene): string {
  const names = new Set([scene.environment?.uuid ?? ""]);
  scene.traverseVisible((thing) => {
    if (thing instanceof Light) {
      names.add(thing.uuid);
    } else if (isDrawn(thing)) {
      names.add(`${thing.material.uuid} ${thing.material.version} ${thing.receiveShadow}`);
    }
  });
  return [...names].toSorted().join(",");
}

function isDrawn(thing: unknown): thing is Mesh & { material: Material } {
  return thing instanceof Mesh && !Array.isArray(thing.material) && thing.renderOrder < MARKS_LAST;
}
