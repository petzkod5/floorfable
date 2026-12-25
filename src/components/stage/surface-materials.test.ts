import { Color } from "three";
import type { Texture } from "three";
import { describe, expect, it, vi } from "vitest";

import { SURFACES } from "../../lib/materials.ts";
import type { SurfacePictures } from "../../lib/textures/paint-surface.ts";
import type { SurfaceMaterial } from "./surface-material.ts";
import { makeSurfaceMaterials } from "./surface-materials.ts";
import type { PaintSurface } from "./surface-materials.ts";

const pictures: SurfacePictures = {
  pixels: 1,
  color: new Uint8Array([200, 150, 100, 255]),
  normal: new Uint8Array([128, 128, 255, 255]),
  average: [0.5, 0.3, 0.2],
  roughness: { pixels: 1, picture: new Uint8Array([0, 128, 0, 255]), average: 0.5 },
};
const oakPlain = new Color(SURFACES.oak.plain);
const paintAny = vi.fn<PaintSurface>().mockResolvedValue(pictures);
const failToPaint = vi.fn<PaintSurface>().mockRejectedValue(new Error("No workers here"));

async function settle(): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<null>();
  setTimeout(() => resolve(null), 0);
  await promise;
}

function texturesOf({ map, normalMap, roughnessMap }: SurfaceMaterial): Texture[] {
  if (!map || !normalMap || !roughnessMap) {
    throw new Error("Every surface has all its textures from the start.");
  }
  return [map, normalMap, roughnessMap];
}

describe("makeSurfaceMaterials", () => {
  it("stays plain if pictures can't be painted", async () => {
    const warn = vi.spyOn(console, "warn").mockReturnValue();
    const surfaces = makeSurfaceMaterials(["bedroom"]);
    const before = surfaces.floor("bedroom").map;
    const onArrival = vi.fn<() => void>();
    surfaces.paint(failToPaint, onArrival);
    await settle();

    expect(surfaces.floor("bedroom").map).toBe(before);
    expect(surfaces.floor("bedroom").color.equals(oakPlain)).toBe(true);
    expect(onArrival).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(2);

    warn.mockRestore();
  });

  it("disposes of everything it made", async () => {
    const surfaces = makeSurfaceMaterials(["bedroom"]);
    surfaces.paint(paintAny, vi.fn<() => void>());
    await settle();
    const oak = surfaces.floor("bedroom");
    const onDispose = vi.fn<() => void>();
    for (const material of [oak, surfaces.walls]) {
      material.addEventListener("dispose", onDispose);
      for (const texture of texturesOf(material)) {
        texture.addEventListener("dispose", onDispose);
      }
    }
    surfaces.dispose();

    expect(onDispose).toHaveBeenCalledTimes(8);
  });

  it("ignores pictures that arrive after the home is gone", async () => {
    const onArrival = vi.fn<() => void>();
    const stop = makeSurfaceMaterials(["bedroom"]).paint(paintAny, onArrival);
    stop();
    await settle();

    expect(onArrival).not.toHaveBeenCalled();
  });
});
