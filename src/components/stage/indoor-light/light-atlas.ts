import { DataTexture, HalfFloatType, LinearFilter, RGBAFormat } from "three";
import { texture, uniform } from "three/tsl";

import { ATLAS_SIZE, SPOTS } from "./chart.ts";

const numbers = new Uint16Array(SPOTS * 4);
const picture = new DataTexture(numbers, ATLAS_SIZE, ATLAS_SIZE, RGBAFormat, HalfFloatType);
picture.minFilter = LinearFilter;
picture.magFilter = LinearFilter;
picture.needsUpdate = true;

export const lightAtlas = { numbers, picture, node: texture(picture) };
export const measuredShare = uniform(0);
export const evenShare = uniform(1);
export const cornerShare = uniform(1);

let isWanted = false;

export function readsAtlas(): boolean {
  return isWanted;
}

export function readAtlas(isOn: boolean): void {
  isWanted = isOn;
}
