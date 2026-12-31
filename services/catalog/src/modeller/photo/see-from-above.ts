import { boundsOf } from "../mesh/mesh.ts";
import type { Mesh } from "../mesh/mesh.ts";
import type { Vector } from "../mesh/vector.ts";
import { render } from "./render.ts";
import type { Camera, Texture } from "./render.ts";
import { countPixels, isCovered, MARGIN } from "./view.ts";

export type Plan = { spots: Pick<Vector, "x" | "z">[]; area: number };

const SIDE = 256;
const HIGH_ABOVE: Camera = { azimuth: 0, elevation: 90, distance: 1000 };
const PLAIN: Texture = { side: 1, pixels: Buffer.alloc(3) };

export function seeFromAbove(mesh: Mesh): Plan {
  const { min, size } = boundsOf(mesh);
  const view = render(mesh, HIGH_ABOVE, PLAIN, SIDE);
  const step = Math.max(size.x, size.z) / (SIDE * (1 - 2 * MARGIN));
  const spots = Array.from({ length: countPixels(view) }, (_, index) => index)
    .filter((index) => isCovered(view, index))
    .map((index) => ({
      x: min.x + size.x / 2 + ((index % SIDE) + 0.5 - SIDE / 2) * step,
      z: min.z + size.z / 2 + (Math.floor(index / SIDE) + 0.5 - SIDE / 2) * step,
    }));
  return { spots, area: spots.length * step ** 2 };
}
