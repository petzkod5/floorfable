import type { Camera, Scene } from "three";
import type { WebGPURenderer } from "three/webgpu";

import { isUnderRoof } from "../../../lib/plan/roof.ts";
import type { Slab } from "../../../lib/plan/roof.ts";
import { exposure as liveExposure, USUAL_EXPOSURE } from "../effects/film-color.ts";
import { developPhoto } from "./develop-photo.ts";
import type { Darkroom } from "./develop-photo.ts";
import { longerIndoors } from "./indoors.ts";
import type { PhotoBlur } from "./photo-blur.ts";
import { photoLens } from "./photo-lens.ts";
import { prepareScene } from "./prepare-scene.ts";
import { drawPanorama, findFade, findSky } from "./sky-panorama.ts";

export type LiveView = { gl: WebGPURenderer; scene: Scene; camera: Camera };
export type RoofsOver = { rooms: Slab[]; you: Slab[] };
export type PhotoOptions = { roofs: RoofsOver; blur: PhotoBlur };

export async function takePhoto(
  { gl, scene, camera }: LiveView,
  { roofs, blur }: PhotoOptions,
  darkroom: Darkroom,
): Promise<Blob> {
  const { position: eye } = camera;
  const exposure = USUAL_EXPOSURE * (isUnderRoof(eye, roofs.you) ? longerIndoors() : 1);
  const sky = findSky(scene);
  const photo = prepareScene(scene, { roof: roofs.rooms, eye, fade: findFade(scene, sky), exposure });
  const lens = photoLens(camera, { scene, blur, isIndoors: photo.isIndoors });
  const panorama = sky && (await drawPanorama(gl, sky));
  if (panorama) {
    photo.scene.background = panorama;
  }
  photo.scene.backgroundIntensity = liveExposure.value / exposure;
  try {
    return await developPhoto({ scene: photo.scene, camera: lens, exposure }, darkroom);
  } finally {
    photo.dispose();
    panorama?.dispose();
  }
}
