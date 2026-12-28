import { Group } from "three";
import type { Camera, Scene } from "three";
import type { WebGPURenderer } from "three/webgpu";

import { buildForFloorMirror, buildForView } from "../early-shaders/build-shaders.ts";
import { takeTurn } from "../early-shaders/take-turn.ts";
import type { StoreModel } from "./store-model.ts";
import { StorePiece } from "./store-piece.ts";

type Stage = { renderer: WebGPURenderer; scene: Scene; camera: Camera; hasFloorMirror: boolean };

export async function prepareModel(model: StoreModel, { hasFloorMirror, ...stage }: Stage): Promise<void> {
  const things = new Group().add(samplePiece(model));
  things.updateMatrixWorld(true);
  try {
    await takeTurn(stage.renderer, () => stage.renderer.initTexture(model.map));
    await buildForView({ ...stage, things });
    if (hasFloorMirror) {
      await buildForFloorMirror({ ...stage, things });
    }
  } catch (error) {
    console.warn("The 3D model of a store product couldn't be prepared, so the picture may stutter.", error);
  }
}

function samplePiece(model: StoreModel): StorePiece {
  const { x: width, y: height, z: depth } = model.size;
  const place = { at: { x: 0, z: 0 }, angle: 0, bottom: 0 };
  return new StorePiece(model, { type: "product", productId: "", title: "", width, height, depth, ...place }, null);
}
