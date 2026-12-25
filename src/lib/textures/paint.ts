import { mix } from "./mix.ts";
import { valueAt } from "./strips.ts";
import type { Strip } from "./strips.ts";

export type Paint = readonly [red: number, green: number, blue: number];
export type Colors = readonly [red: Strip, green: Strip, blue: Strip];
export type Sheet = { colors: Colors; heights: Strip; roughness: Strip };
type Bed = { paint: Paint; lights: Strip; tops: Strip };
export type Pattern = (row: number, sheet: Sheet) => void;

type Channel = (typeof CHANNELS)[number];

const CHANNELS = [0, 1, 2] as const;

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

export function coat(colors: Colors, paint: Paint): void {
  for (const channel of CHANNELS) {
    colors[channel].fill(paint[channel]);
  }
}

export function splitChannels(paints: readonly Paint[]): Colors {
  const levelsOf = (channel: Channel): Strip => Float64Array.from(paints, (paint) => paint[channel]);
  return [levelsOf(0), levelsOf(1), levelsOf(2)];
}

export function coatPieces(colors: Colors, paints: Colors, pieces: Uint8Array): void {
  for (const channel of CHANNELS) {
    const levels = paints[channel];
    const color = colors[channel];
    for (let column = 0; column < color.length; column++) {
      color[column] = valueAt(levels, pieces[column] ?? 0);
    }
  }
}

export function blendIn(colors: Colors, paint: Paint, shares: Strip): void {
  for (const channel of CHANNELS) {
    const color = colors[channel];
    const wanted = paint[channel];
    for (let column = 0; column < color.length; column++) {
      color[column] = mix(valueAt(color, column), wanted, valueAt(shares, column));
    }
  }
}

export function shadeBy(colors: Colors, lights: Strip): void {
  for (const color of colors) {
    for (let column = 0; column < color.length; column++) {
      color[column] = valueAt(color, column) * valueAt(lights, column);
    }
  }
}

export function layOver(colors: Colors, { paint, lights, tops }: Bed): void {
  for (const channel of CHANNELS) {
    const color = colors[channel];
    const level = paint[channel];
    for (let column = 0; column < color.length; column++) {
      color[column] = mix(level * valueAt(lights, column), valueAt(color, column), valueAt(tops, column));
    }
  }
}

export function toLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}
