export type View = { side: number; pixels: Buffer };

export type Colour = readonly [number, number, number];

export const CHANNELS = 4;
export const MARGIN = 1 / 32;

const OPAQUE_ENOUGH = 128;

export function isCovered({ pixels }: View, index: number): boolean {
  return pixels.readUInt8(index * CHANNELS + 3) >= OPAQUE_ENOUGH;
}

export function colourAt({ pixels }: { pixels: Buffer }, index: number, channels = CHANNELS): Colour {
  const place = index * channels;
  return [pixels.readUInt8(place) / 255, pixels.readUInt8(place + 1) / 255, pixels.readUInt8(place + 2) / 255];
}

export function countPixels({ side }: View): number {
  return side * side;
}
