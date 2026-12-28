import { MeshStandardMaterial, PointLight, Triangle } from "three";
import type { BufferGeometry, Mesh } from "three";

import { FINISH_NAMES, FINISHES } from "../../../lib/finishes.ts";
import type { FinishName } from "../../../lib/finishes.ts";
import { RELIEF_NAMES } from "../../../lib/reliefs.ts";
import { allTriangles, cornersOf } from "../indoor-light/patches.ts";
import { LAMP_COLOR, lampLight, lampsOf, SHADE_COLOR } from "../lamps.ts";
import type { FurnitureRelief } from "../relief/furniture-relief.ts";

export type Part = { geometry: BufferGeometry; material: MeshStandardMaterial; hidesLight: boolean };

type Look = { relief: FurnitureRelief | null; exposure: number };

export function splitByFinish(furniture: BufferGeometry, look: Look): Part[] {
  const finish = furniture.getAttribute("finish");
  const corners = allTriangles(furniture)
    .filter((triangle) => hasSize(furniture, triangle))
    .flatMap((triangle) => cornersOf(furniture, triangle));
  return FINISH_NAMES.map((name, index) => ({
    name,
    kept: corners.filter((corner) => finish.getX(corner) === index),
  }))
    .filter(({ kept }) => kept.length > 0)
    .map(({ name, kept }) => ({
      geometry: furniture.clone().setIndex(kept).toNonIndexed().deleteAttribute("finish"),
      material: photoMaterial(name, look),
      hidesLight: name !== "lampshade",
    }));
}

function hasSize(furniture: BufferGeometry, triangle: number): boolean {
  const [first = 0, second = 0, third = 0] = cornersOf(furniture, triangle);
  return (
    new Triangle().setFromAttributeAndIndices(furniture.getAttribute("position"), first, second, third).getArea() > 0
  );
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

function photoMaterial(name: FinishName, { relief, exposure }: Look): MeshStandardMaterial {
  const finish = FINISHES[name];
  const material = new MeshStandardMaterial({ ...finish, vertexColors: true });
  if (name === "lampshade") {
    material.emissive.copy(SHADE_COLOR).multiplyScalar(lampLight.value / exposure);
  }
  const known = RELIEF_NAMES.find((candidate) => candidate === name);
  if (relief && known) {
    const { normal, roughness, averageRoughness } = relief.layers[known];
    material.normalMap = normal.value;
    material.roughnessMap = roughness.value;
    material.roughness = finish.roughness / averageRoughness.value;
  }
  return material;
}
