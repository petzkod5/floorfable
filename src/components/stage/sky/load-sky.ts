import { HalfFloatType, RenderTarget, Scene } from "three";
import type { Camera } from "three";
import type { WebGPURenderer } from "three/webgpu";

import { readSkyData, SKY_DATA_URL } from "../../../lib/sky-data.ts";
import type { SkyData } from "../../../lib/sky-data.ts";
import { createSmoothTargetWithDepth } from "../effects/light-target.ts";
import { Sky } from "./sky.ts";

type Preparation = { gl: WebGPURenderer; scene: Scene; camera: Camera };

export async function loadSky(gl: WebGPURenderer, camera: Camera, signal: AbortSignal): Promise<Sky> {
  const sky = new Sky(await downloadSkyData(signal));
  const scene = new Scene().add(sky.dome, sky.haze);
  await prepareFor(createSmoothTargetWithDepth().target, { gl, scene, camera });
  await prepareFor(new RenderTarget(1, 1, { type: HalfFloatType }), { gl, scene, camera });
  scene.remove(sky.dome, sky.haze);
  return sky;
}

async function prepareFor(target: RenderTarget, { gl, scene, camera }: Preparation): Promise<void> {
  const previous = gl.getRenderTarget();
  gl.setRenderTarget(target);
  const compiled = gl.compileAsync(scene, camera);
  gl.setRenderTarget(previous);
  await compiled;
  target.dispose();
}

async function downloadSkyData(signal: AbortSignal): Promise<SkyData> {
  const response = await fetch(SKY_DATA_URL, { signal });
  if (!response.ok) {
    throw new Error(`The sky's data can't be downloaded: ${response.status}`);
  }
  return readSkyData(await response.json());
}
