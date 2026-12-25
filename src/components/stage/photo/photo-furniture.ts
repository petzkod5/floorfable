import { MeshStandardMaterial } from "three";
import type { BufferGeometry } from "three";

import { FINISH_NAMES, FINISHES } from "../../../lib/finishes.ts";

type Part = { geometry: BufferGeometry; material: MeshStandardMaterial };

export function splitByFinish(furniture: BufferGeometry): Part[] {
  const finish = furniture.getAttribute("finish");
  const corners = Array.from({ length: finish.count }, (_, corner) => corner);
  return FINISH_NAMES.map((name, index) => ({
    look: FINISHES[name],
    kept: corners.filter((corner) => finish.getX(corner) === index),
  }))
    .filter(({ kept }) => kept.length > 0)
    .map(({ look, kept }) => ({
      geometry: furniture.clone().setIndex(kept).toNonIndexed().deleteAttribute("finish"),
      material: new MeshStandardMaterial({ ...look, vertexColors: true }),
    }));
}
