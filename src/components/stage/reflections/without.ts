import type { Object3D } from "three";

const NO_LAYERS = 0;

export function drawWithout(things: Object3D[], draw: () => void): void {
  const hidden = things.map((thing) => ({ thing, mask: thing.layers.mask }));
  try {
    for (const { thing } of hidden) {
      thing.layers.mask = NO_LAYERS;
    }
    draw();
  } finally {
    for (const { thing, mask } of hidden) {
      thing.layers.mask = mask;
    }
  }
}
