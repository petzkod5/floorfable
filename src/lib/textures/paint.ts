import { mix } from "./noise.ts";

export type Paint = readonly [red: number, green: number, blue: number];
export type Dab = { paint: Paint; height: number };
export type Pattern = (x: number, y: number) => Dab;

export function paintFrom(hex: string): Paint {
  const value = Number.parseInt(hex.slice(1), 16);
  return [Math.floor(value / 65_536) / 255, (Math.floor(value / 256) % 256) / 255, (value % 256) / 255];
}

export function blend(from: Paint, to: Paint, share: number): Paint {
  return [mix(from[0], to[0], share), mix(from[1], to[1], share), mix(from[2], to[2], share)];
}

export function shade([red, green, blue]: Paint, light: number): Paint {
  return [red * light, green * light, blue * light];
}

export function toLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}
