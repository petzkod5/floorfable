import type { RootState } from "@react-three/fiber";

import { isUnderRoof } from "../../../lib/plan/roof.ts";
import type { Slab } from "../../../lib/plan/roof.ts";
import { asWebGpu } from "../create-renderer.ts";
import { exposure as liveExposure, USUAL_EXPOSURE } from "../effects/film-color.ts";
import { developPhoto } from "./develop-photo.ts";
import type { Darkroom } from "./develop-photo.ts";
import { longerIndoors } from "./indoors.ts";
import type { PhotoBlur } from "./photo-blur.ts";
import { photoLens } from "./photo-lens.ts";
import { prepareScene } from "./prepare-scene.ts";
import { drawPanorama, findFade, findSky } from "./sky-panorama.ts";

export type RoofsOver = { rooms: Slab[]; you: Slab[] };
export type PhotoOptions = { roofs: RoofsOver; blur: PhotoBlur };

export async function takePhoto(
  view: Pick<RootState, "gl" | "scene" | "camera" | "clock" | "advance">,
  { roofs, blur }: PhotoOptions,
  darkroom: Darkroom,
): Promise<Blob> {
  finishRising(view);
  const { gl, scene, camera } = view;
  const { position: eye } = camera;
  const exposure = USUAL_EXPOSURE * (isUnderRoof(eye, roofs.you) ? longerIndoors() : 1);
  const sky = findSky(scene);
  const photo = prepareScene(scene, { roof: roofs.rooms, eye, fade: findFade(scene, sky), exposure });
  const lens = photoLens(camera, { scene, blur, isIndoors: photo.isIndoors });
  const panorama = sky && (await drawPanorama(asWebGpu(gl), sky));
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

function finishRising({ advance, clock }: Pick<RootState, "clock" | "advance">): void {
  advance(clock.getElapsedTime());
}
