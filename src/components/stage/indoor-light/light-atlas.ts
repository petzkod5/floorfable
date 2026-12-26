import { Color, DataTexture, HalfFloatType, LinearFilter, RedFormat, RGBAFormat, Vector4 } from "three";
import { texture, uniform } from "three/tsl";

import { ATLAS_SIZE, SPOTS } from "./chart.ts";
import { LAMP_SHEET_SIZE } from "./lamp-sheet.ts";

const numbers = new Uint16Array(SPOTS * 4);
const picture = smoothed(new DataTexture(numbers, ATLAS_SIZE, ATLAS_SIZE, RGBAFormat, HalfFloatType));
const lampNumbers = new Uint16Array(LAMP_SHEET_SIZE ** 2);
const lampPicture = smoothed(new DataTexture(lampNumbers, LAMP_SHEET_SIZE, LAMP_SHEET_SIZE, RedFormat, HalfFloatType));

export const lightAtlas = { numbers, picture, node: texture(picture) };
export const lampAtlas = { numbers: lampNumbers, picture: lampPicture, node: texture(lampPicture) };
export const lampColor = uniform(new Color(0, 0, 0));
export const measuredShare = uniform(new Vector4(0, 0, 0, 0));
export const evenShare = uniform(1);
export const cornerShare = uniform(1);

let isWanted = false;

function smoothed(sheet: DataTexture): DataTexture {
  sheet.minFilter = LinearFilter;
  sheet.magFilter = LinearFilter;
  sheet.needsUpdate = true;
  return sheet;
}

export function readsAtlas(): boolean {
  return isWanted;
}

export function readAtlas(isOn: boolean): void {
  isWanted = isOn;
}
