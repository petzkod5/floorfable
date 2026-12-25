import { PerspectiveCamera } from "three";
import type { Camera, Scene } from "three";
import type { WebGPURenderer } from "three/webgpu";

import type { Slab } from "../../../lib/plan/roof.ts";
import { exposure as filmExposure } from "../effects/film-color.ts";
import { developPhoto } from "./develop-photo.ts";
import type { Darkroom } from "./develop-photo.ts";
import { prepareScene } from "./prepare-scene.ts";
import { drawPanorama, findFade, findSky } from "./sky-panorama.ts";

export type LiveView = { gl: WebGPURenderer; scene: Scene; camera: Camera };

const INDOOR_EXPOSURE = 2;

export async function takePhoto({ gl, scene, camera }: LiveView, roof: Slab[], darkroom: Darkroom): Promise<Blob> {
  const lens = new PerspectiveCamera().copy(camera instanceof PerspectiveCamera ? camera : new PerspectiveCamera());
  const sky = findSky(scene);
  const photo = prepareScene(scene, { roof, eye: lens.position, fade: findFade(scene, sky) });
  const panorama = sky && (await drawPanorama(gl, sky));
  if (panorama) {
    photo.scene.background = panorama;
  }
  const longer = photo.isIndoors ? INDOOR_EXPOSURE : 1;
  photo.scene.backgroundIntensity = 1 / longer;
  try {
    return await developPhoto({ scene: photo.scene, camera: lens, exposure: filmExposure.value * longer }, darkroom);
  } finally {
    photo.dispose();
    panorama?.dispose();
  }
}
