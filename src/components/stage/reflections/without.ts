import type { Object3D } from "three";

import { LEFT_OUT_OF_VIEW } from "../view-layers.ts";

export function drawWithout(things: Object3D[], draw: () => void): void {
  const hidden = things.map((thing) => ({ thing, mask: thing.layers.mask }));
  try {
    for (const { thing } of hidden) {
      thing.layers.mask = LEFT_OUT_OF_VIEW;
    }
    draw();
  } finally {
    for (const { thing, mask } of hidden) {
      thing.layers.mask = mask;
    }
  }
}
