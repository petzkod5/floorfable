import { MeshStandardMaterial } from "three";
import type { BufferGeometry } from "three";

import { FINISH_NAMES, FINISHES } from "../../../lib/finishes.ts";
import type { FinishName } from "../../../lib/finishes.ts";
import { RELIEF_NAMES } from "../../../lib/reliefs.ts";
import type { FurnitureRelief } from "../relief/furniture-relief.ts";

type Part = { geometry: BufferGeometry; material: MeshStandardMaterial };

export function splitByFinish(furniture: BufferGeometry, relief: FurnitureRelief | null): Part[] {
  const finish = furniture.getAttribute("finish");
  const corners = Array.from({ length: finish.count }, (_, corner) => corner);
  return FINISH_NAMES.map((name, index) => ({
    name,
    kept: corners.filter((corner) => finish.getX(corner) === index),
  }))
    .filter(({ kept }) => kept.length > 0)
    .map(({ name, kept }) => ({
      geometry: furniture.clone().setIndex(kept).toNonIndexed().deleteAttribute("finish"),
      material: photoMaterial(name, relief),
    }));
}

function photoMaterial(name: FinishName, relief: FurnitureRelief | null): MeshStandardMaterial {
  const look = FINISHES[name];
  const material = new MeshStandardMaterial({ ...look, vertexColors: true });
  const known = RELIEF_NAMES.find((candidate) => candidate === name);
  if (relief && known) {
    const { normal, roughness, averageRoughness } = relief.layers[known];
    material.normalMap = normal.value;
    material.roughnessMap = roughness.value;
    material.roughness = look.roughness / averageRoughness.value;
  }
  return material;
}
