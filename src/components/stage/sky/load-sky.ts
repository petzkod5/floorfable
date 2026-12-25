import { Scene } from "three";
import type { Camera } from "three";
import type { WebGPURenderer } from "three/webgpu";

import { readSkyData, SKY_DATA_URL } from "../../../lib/sky-data.ts";
import type { SkyData } from "../../../lib/sky-data.ts";
import { buildForFloorMirror, buildForView } from "../early-shaders/build-shaders.ts";
import { Sky } from "./sky.ts";

export async function loadSky(gl: WebGPURenderer, camera: Camera, signal: AbortSignal): Promise<Sky> {
  const sky = new Sky(await downloadSkyData(signal));
  const scene = new Scene().add(sky.dome, sky.haze);
  const shaders = { renderer: gl, things: scene, camera };
  await buildForView(shaders);
  await buildForFloorMirror(shaders);
  scene.remove(sky.dome, sky.haze);
  return sky;
}

async function downloadSkyData(signal: AbortSignal): Promise<SkyData> {
  const response = await fetch(SKY_DATA_URL, { signal });
  if (!response.ok) {
    throw new Error(`The sky's data can't be downloaded: ${response.status}`);
  }
  return readSkyData(await response.json());
}
