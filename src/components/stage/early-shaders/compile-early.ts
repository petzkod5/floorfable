import type { Camera, Object3D, RenderTarget, Scene } from "three";
import type { WebGPURenderer } from "three/webgpu";

import { giveUpWhenStuck } from "./give-up-when-stuck.ts";
import { takeTurn } from "./take-turn.ts";

export type Compilation = {
  renderer: WebGPURenderer;
  things: Object3D;
  camera: Camera;
  scene?: Scene;
  target: RenderTarget;
};

export async function compileEarly(compilation: Compilation): Promise<void> {
  try {
    await takeTurn(compilation.renderer, async () =>
      giveUpWhenStuck(async (reportProgress) => compileOutOfViewToo(compilation, reportProgress)),
    );
  } finally {
    compilation.target.dispose();
  }
}

async function compileOutOfViewToo(compilation: Compilation, reportProgress: () => void): Promise<void> {
  const { renderer, things, camera, scene, target } = compilation;
  const culled = findCulled(things);
  const before = { target: renderer.getRenderTarget(), depth: renderer.depth };
  setCulled(culled, false);
  renderer.setRenderTarget(target);
  renderer.depth = target.depthBuffer;
  const compiled = renderer.compileAsync(things, camera, scene, reportProgress);
  renderer.depth = before.depth;
  renderer.setRenderTarget(before.target);
  setCulled(culled, true);
  await compiled;
}

function findCulled(things: Object3D): Object3D[] {
  const culled: Object3D[] = [];
  things.traverseVisible((thing) => {
    if (thing.frustumCulled) {
      culled.push(thing);
    }
  });
  return culled;
}

function setCulled(things: Object3D[], isCulled: boolean): void {
  for (const thing of things) {
    thing.frustumCulled = isCulled;
  }
}
