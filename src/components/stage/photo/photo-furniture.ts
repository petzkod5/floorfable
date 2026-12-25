import { MeshStandardMaterial, PointLight } from "three";
import type { BufferGeometry, Mesh } from "three";

import { FINISH_NAMES, FINISHES } from "../../../lib/finishes.ts";
import type { FinishName } from "../../../lib/finishes.ts";
import { RELIEF_NAMES } from "../../../lib/reliefs.ts";
import { USUAL_EXPOSURE } from "../effects/film-color.ts";
import { LAMP_COLOR, lampLight, lampsOf, SHADE_COLOR } from "../lamps.ts";
import type { FurnitureRelief } from "../relief/furniture-relief.ts";
import { INDOOR_EXPOSURE } from "./indoors.ts";

type Part = { geometry: BufferGeometry; material: MeshStandardMaterial; hidesLight: boolean };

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
      hidesLight: name !== "lampshade",
    }));
}

export function photoLamps({ geometry, matrixWorld }: Mesh): PointLight[] {
  if (lampLight.value === 0) {
    return [];
  }
  return lampsOf(geometry).map(({ at, strength }) => {
    const lamp = new PointLight(LAMP_COLOR, strength * lampLight.value);
    lamp.position.copy(at).applyMatrix4(matrixWorld);
    return lamp;
  });
}

function photoMaterial(name: FinishName, relief: FurnitureRelief | null): MeshStandardMaterial {
  const look = FINISHES[name];
  const material = new MeshStandardMaterial({ ...look, vertexColors: true });
  if (name === "lampshade") {
    material.emissive.copy(SHADE_COLOR).multiplyScalar(lampLight.value / (USUAL_EXPOSURE * INDOOR_EXPOSURE));
  }
  const known = RELIEF_NAMES.find((candidate) => candidate === name);
  if (relief && known) {
    const { normal, roughness, averageRoughness } = relief.layers[known];
    material.normalMap = normal.value;
    material.roughnessMap = roughness.value;
    material.roughness = look.roughness / averageRoughness.value;
  }
  return material;
}
