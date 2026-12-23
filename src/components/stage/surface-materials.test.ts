import { Color, NoColorSpace, SRGBColorSpace } from "three";
import type { MeshStandardMaterial, Texture } from "three";
import { describe, expect, it, vi } from "vitest";

import { SURFACES } from "../../lib/materials.ts";
import type { SurfacePictures } from "../../lib/textures/paint-surface.ts";
import { makeSurfaceMaterials } from "./surface-materials.ts";
import type { PaintSurface } from "./surface-materials.ts";

const pictures: SurfacePictures = {
  pixels: 1,
  color: new Uint8Array([200, 150, 100, 255]),
  normal: new Uint8Array([128, 128, 255, 255]),
  average: [0.5, 0.3, 0.2],
};
const oakPlain = new Color(SURFACES.oak.plain);
const paintAny = vi.fn<PaintSurface>().mockResolvedValue(pictures);
const failToPaint = vi.fn<PaintSurface>().mockRejectedValue(new Error("No workers here"));

async function settle(): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<null>();
  setTimeout(() => resolve(null), 0);
  await promise;
}

function texturesOf({ map, normalMap }: MeshStandardMaterial): { map: Texture; normalMap: Texture } {
  if (!map || !normalMap) {
    throw new Error("Every surface has both textures from the start.");
  }
  return { map, normalMap };
}

describe("makeSurfaceMaterials", () => {
  it("shares one material between rooms with the same floor", () => {
    const surfaces = makeSurfaceMaterials(["bedroom", "living", "kitchen"]);

    expect(surfaces.floor("bedroom")).toBe(surfaces.floor("living"));
    expect(surfaces.floor("kitchen")).not.toBe(surfaces.floor("living"));
  });

  it("paints each surface once, and only for what the home has", async () => {
    const paint = vi.fn<PaintSurface>(paintAny);
    makeSurfaceMaterials(["bedroom", "living", "bedroom"]).paint(paint, vi.fn<() => void>());
    await settle();

    expect(paint.mock.calls.map(([name]) => name).toSorted()).toStrictEqual(["oak", "plaster"]);
  });

  it("starts plain, then shows each picture at true size and asks for a frame", async () => {
    const surfaces = makeSurfaceMaterials(["bedroom"]);
    const oak = surfaces.floor("bedroom");
    const shaderVersion = oak.version;

    expect(oak.color.equals(oakPlain)).toBe(true);

    const onArrival = vi.fn<() => void>();
    surfaces.paint(paintAny, onArrival);
    await settle();
    const { map, normalMap } = texturesOf(oak);

    expect(onArrival).toHaveBeenCalledTimes(2);
    expect(map.repeat.x * SURFACES.oak.meters).toBeCloseTo(1);
    expect(map.repeat.equals(normalMap.repeat)).toBe(true);
    expect([map.colorSpace, normalMap.colorSpace]).toStrictEqual([SRGBColorSpace, NoColorSpace]);
    expect(surfaces.walls.map).toBe(surfaces.ceiling.map);
    expect(oak.version).toBe(shaderVersion);
  });

  it("tints pictures so the home keeps its brightness when they arrive", async () => {
    const surfaces = makeSurfaceMaterials(["bedroom"]);
    surfaces.paint(paintAny, vi.fn<() => void>());
    await settle();
    const seen = surfaces
      .floor("bedroom")
      .color.clone()
      .multiply(new Color(...pictures.average));

    expect(seen.r).toBeCloseTo(oakPlain.r);
    expect(seen.g).toBeCloseTo(oakPlain.g);
    expect(seen.b).toBeCloseTo(oakPlain.b);
  });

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
      texturesOf(material).map.addEventListener("dispose", onDispose);
      texturesOf(material).normalMap.addEventListener("dispose", onDispose);
    }
    surfaces.dispose();

    expect(onDispose).toHaveBeenCalledTimes(6);
  });

  it("ignores pictures that arrive after the home is gone", async () => {
    const onArrival = vi.fn<() => void>();
    const stop = makeSurfaceMaterials(["bedroom"]).paint(paintAny, onArrival);
    stop();
    await settle();

    expect(onArrival).not.toHaveBeenCalled();
  });
});
