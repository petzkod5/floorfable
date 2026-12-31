import { blend, paintFrom, toLinear } from "../../../lib/textures/paint.ts";
import type { Paint } from "../../../lib/textures/paint.ts";

const GROUT = "#8f8b84";
const GROUT_SHARE = 0.35;
const PALE_GROUT = "#eeede8";
const PALE_SHARE = 0.4;
const PALE_TILE = 0.75;
const GAMMA_IN_THREE = 0.41666;

export function groutFor(tile: string): string {
  return mixInLight(tile, GROUT, GROUT_SHARE);
}

export function groutInContrastTo(tile: string): string {
  return lightnessOf(tile) > PALE_TILE ? groutFor(tile) : mixInLight(tile, PALE_GROUT, PALE_SHARE);
}

function lightnessOf(color: string): number {
  const paint = paintFrom(color);
  return (Math.max(...paint) + Math.min(...paint)) / 2;
}

function mixInLight(from: string, to: string, share: number): string {
  const mixed = blend(lightFrom(from), lightFrom(to), share);
  return `#${mixed.map((channel) => hexOf(channel)).join("")}`;
}

function lightFrom(color: string): Paint {
  const [red, green, blue] = paintFrom(color);
  return [toLinear(red), toLinear(green), toLinear(blue)];
}

function hexOf(linear: number): string {
  const channel = linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** GAMMA_IN_THREE - 0.055;
  return Math.round(channel * 255)
    .toString(16)
    .padStart(2, "0");
}
