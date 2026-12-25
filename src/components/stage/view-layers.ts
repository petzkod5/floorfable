import { Layers } from "three";

const LEFT_OUT = 1;

export const LEFT_OUT_OF_VIEW = maskOf(LEFT_OUT);
export const SEEN_BY_THE_SUN = maskOf(0, LEFT_OUT);

function maskOf(...channels: number[]): number {
  const layers = new Layers();
  layers.disableAll();
  for (const channel of channels) {
    layers.enable(channel);
  }
  return layers.mask;
}
