import { Color, MeshBasicMaterial } from "three";

import { beforeFilm } from "./effects/before-film.ts";
import { GRAPHITE, GRAPHITE_CLOTH } from "./stage-colors.ts";

const CLOTH = new Color(GRAPHITE_CLOTH);
const EARTH = new Color(0.27, 0.26, 0.23);
export const EARTH_IN_PHOTOS = EARTH.clone().multiplyScalar(0.55);
const SKY_TINT = 0.15;
const NIGHT_VISION = 0.25;
const DARKEST = 1e-4;

export class GroundMaterial extends MeshBasicMaterial {
  readonly inPhotos = CLOTH.clone();
  private readonly earth = new Color();

  match(background: Color, outdoors: number): void {
    const { r: red, g: green, b: blue } = background;
    const brightness = Math.max(DARKEST, red * 0.2126 + green * 0.7152 + blue * 0.0722);
    this.earth.setScalar(brightness).lerp(background, SKY_TINT).multiply(EARTH);
    this.earth.multiplyScalar(brightness ** -NIGHT_VISION);
    this.color.lerpColors(beforeFilm(GRAPHITE), this.earth, outdoors);
    this.inPhotos.lerpColors(CLOTH, EARTH_IN_PHOTOS, outdoors);
  }
}
