import { Color, SRGBColorSpace } from "three";

const GROUT = new Color("#8f8b84");
const GROUT_SHARE = 0.35;
const PALE_GROUT = new Color("#eeede8");
const PALE_SHARE = 0.4;
const PALE_TILE = 0.75;

export function groutFor(tile: string): string {
  return `#${new Color(tile).lerp(GROUT, GROUT_SHARE).getHexString()}`;
}

export function groutInContrastTo(tile: string): string {
  const { l: lightness } = new Color(tile).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace);
  return lightness > PALE_TILE ? groutFor(tile) : `#${new Color(tile).lerp(PALE_GROUT, PALE_SHARE).getHexString()}`;
}
