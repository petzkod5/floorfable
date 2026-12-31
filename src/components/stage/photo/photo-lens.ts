import { PerspectiveCamera } from "three";
import type { Camera, Scene } from "three";
import { PhysicalCamera } from "three-gpu-pathtracer";

import { findFocus } from "../find-focus.ts";
import { asPerspective } from "../perspective.ts";
import type { PhotoBlur } from "./photo-blur.ts";

const MILLIMETERS = 1000;
const FAR_AWAY = 1000;
const FURTHEST_INDOORS = 4;
const APERTURE_PER_METER: Record<Exclude<PhotoBlur, "off">, number> = { soft: 0.012, strong: 0.035 };

type Setting = { scene: Scene; blur: PhotoBlur; isIndoors: boolean };

export function photoLens(camera: Camera, { scene, blur, isIndoors }: Setting): PerspectiveCamera {
  const plain = new PerspectiveCamera().copy(asPerspective(camera));
  if (blur === "off") {
    return plain;
  }
  const lens = new PhysicalCamera();
  PerspectiveCamera.prototype.copy.call(lens, plain, false);
  lens.focusDistance = Math.min(FAR_AWAY, findFocus(scene, plain));
  const room = isIndoors ? FURTHEST_INDOORS : plain.position.length();
  lens.bokehSize = APERTURE_PER_METER[blur] * Math.min(lens.focusDistance, room) * MILLIMETERS;
  return lens;
}
