import { itemAt } from "../../item-at.ts";
import type { Pose } from "../generator.ts";
import type { Straight } from "../mesh/straighten.ts";
import { shrinkTexture } from "../texture.ts";
import { cutOut } from "./cut-out.ts";
import { findCamera, refineCamera } from "./find-camera.ts";
import type { Match } from "./find-camera.ts";
import { recolour } from "./recolour.ts";
import { render } from "./render.ts";
import type { Texture } from "./render.ts";
import type { View } from "./view.ts";

export type Seen = Match & { photo: View };
type Photo = { picture: Buffer; cutout: Buffer; pose: Pose };

const SEARCH_SIDE = 96;
const COLOUR_SIDE = 256;
const MIN_OUTLINE_FOR_COLOURS = 0.5;

export async function matchPhoto(
  { mesh, seenFrom }: Straight,
  texture: Texture,
  { picture, cutout, pose }: Photo,
): Promise<Seen | null> {
  const views = await cutOut(picture, cutout, [SEARCH_SIDE, COLOUR_SIDE]);
  if (!views) {
    return null;
  }
  const scene = { mesh, texture: await shrinkTexture(texture, COLOUR_SIDE), photo: itemAt(views, 0) };
  const match = pose === "as-photographed" ? refineCamera(scene, seenFrom) : findCamera(scene);
  return { ...match, photo: itemAt(views, 1) };
}

export function correctColours({ mesh }: Straight, texture: Texture, { camera, outline, photo }: Seen): Texture {
  if (outline < MIN_OUTLINE_FOR_COLOURS) {
    return texture;
  }
  return recolour(texture, render(mesh, camera, texture, photo.side), photo);
}
