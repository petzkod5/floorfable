import { Color, MeshBasicMaterial } from "three";

import { beforeFilm } from "./effects/before-film.ts";
import { exposure } from "./effects/film-color.ts";
import { GRAPHITE, GRAPHITE_CLOTH } from "./stage-colors.ts";

export type PhotoLight = { exposure: number; onGround: Color };

const CLOTH = new Color(GRAPHITE_CLOTH);
const EARTH = new Color(0.27, 0.26, 0.23);
export const EARTH_LIGHTING_ROOMS = EARTH.clone().multiplyScalar(0.55);
const SKY_TINT = 0.15;
const NIGHT_VISION = 0.25;
const DARKEST = 1e-4;

export class GroundMaterial extends MeshBasicMaterial {
  private readonly earth = new Color();
  private outdoors = 0;

  match(background: Color, outdoors: number): void {
    const { r: red, g: green, b: blue } = background;
    const brightness = Math.max(DARKEST, red * 0.2126 + green * 0.7152 + blue * 0.0722);
    this.earth.setScalar(brightness).lerp(background, SKY_TINT).multiply(EARTH);
    this.earth.multiplyScalar(brightness ** -NIGHT_VISION);
    this.color.lerpColors(beforeFilm(GRAPHITE), this.earth, outdoors);
    this.outdoors = outdoors;
  }

  inPhotos({ exposure: exposedFor, onGround }: PhotoLight): Color {
    const { r: red, g: green, b: blue } = onGround;
    const asSeen = this.color.clone().multiplyScalar(exposure.value / exposedFor);
    asSeen.multiply(new Color(1 / Math.max(DARKEST, red), 1 / Math.max(DARKEST, green), 1 / Math.max(DARKEST, blue)));
    return CLOTH.clone().lerp(asSeen, this.outdoors);
  }
}
