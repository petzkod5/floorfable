import { BufferAttribute, DynamicDrawUsage } from "three";
import type { BufferGeometry } from "three";
import { abs, attribute, normalLocal, positionLocal, select, uv, varying, vec2, vec3 } from "three/tsl";
import { MeshBasicNodeMaterial } from "three/webgpu";
import type { Node, NodeMaterial } from "three/webgpu";

import { itemAt } from "../../lib/item-at.ts";
import { drawnHeight, placesInWave, riseAt } from "../../lib/plan/rise.ts";
import type { SolidWall } from "../../lib/plan/walls.ts";

export type DrawRise = (seconds: number) => void;

export function drawRisen(material: NodeMaterial): void {
  material.positionNode = vec3(positionLocal.x, positionLocal.y.mul(risenShare()), positionLocal.z);
}

export function risenUv(): Node<"vec2"> {
  const at = uv();
  const isFlat = abs(normalLocal.y).greaterThan(0.5);
  const height = at.y.mul(risenShare());
  return varying(vec2(at.x, select(isFlat, at.y, height)));
}

function risenShare(): Node<"float"> {
  return attribute<"float">("risen", "float");
}

export function createRisenOutline(): NodeMaterial {
  const outline = new MeshBasicNodeMaterial({
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  drawRisen(outline);
  return outline;
}

export function layFlat(solid: BufferGeometry, walls: SolidWall[]): DrawRise {
  const places = placesInWave(walls.map(({ wall }) => wall));
  const cornersPerWall = countCornersPerWall(solid, walls);
  const heights = new Float32Array(countCorners(solid)).fill(drawnHeight(0));
  const risen = new BufferAttribute(heights, 1).setUsage(DynamicDrawUsage);
  solid.setAttribute("risen", risen);

  let drawn = 0;
  return (seconds) => {
    if (seconds === drawn) {
      return;
    }
    drawn = seconds;
    let start = 0;
    for (const [index, place] of places.entries()) {
      const end = start + itemAt(cornersPerWall, index);
      heights.fill(drawnHeight(riseAt(place, seconds)), start, end);
      start = end;
    }
    risen.needsUpdate = true;
  };
}

function countCornersPerWall(solid: BufferGeometry, walls: SolidWall[]): number[] {
  const allBlocks = walls.reduce((sum, { blocks }) => sum + blocks.length, 0);
  return walls.map(({ blocks }) => (blocks.length * countCorners(solid)) / allBlocks);
}

function countCorners({ attributes }: BufferGeometry): number {
  return attributes["position"]?.count ?? 0;
}
