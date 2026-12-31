import { BoxGeometry, CylinderGeometry, SphereGeometry, Texture, Vector3 } from "three";
import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { beforeAll, describe, expect, it, vi } from "vitest";

import gltf from "../../../../../public/furniture/models.json";
import { itemAt } from "../../../../lib/item-at.ts";
import type { ShownProduct, Size } from "../../../../lib/plan/furniture/catalog.ts";
import { furnitureShape } from "../../furniture-models.ts";
import type { FurnitureModels } from "../../furniture-models.ts";
import { lampsOf } from "../../lamps.ts";
import type { Lamp } from "../../lamps.ts";
import { readModels } from "../../read-models.ts";
import { StoreGlassMaterial } from "../store-glass-material.ts";
import { StoreModelMaterial } from "../store-model-material.ts";
import type { StoreModels } from "../store-model.ts";
import { withoutShades } from "./model-shades.ts";
import { ownLamps } from "./own-lamps.ts";

const TALL_AND_WIDE = { width: 1.2, depth: 0.3, height: 1.8 };
const GLOBE = 0.08;
const HEIGHTS = [0.5, 0.75, 1, 1.25, 1.5];
const SIDEWAYS = [0.15, -0.15, 0.15, -0.15, 0.15];
const POLE = new CylinderGeometry(0.012, 0.012, 1.75, 12).translate(0, 0.9, 0);
let models: FurnitureModels = new Map();

function lamp(size: Size): ShownProduct {
  const place = { at: { x: 2, z: 1 }, angle: Math.PI / 2, bottom: 0 };
  return {
    type: "product",
    productId: "shop:lamp",
    title: "Lamp",
    look: { category: "lamp", color: null },
    ...place,
    ...size,
  };
}

function modelOf(...parts: BufferGeometry[]): StoreModels {
  const shape = withoutShades(mergeGeometries(parts));
  const map = new Texture<ImageBitmap>();
  const { width, height, depth } = TALL_AND_WIDE;
  const size = new Vector3(width, height, depth);
  const drawn = { material: new StoreModelMaterial(map), glassMaterial: new StoreGlassMaterial() };
  return new Map([["shop:lamp", { ...drawn, shape, solid: shape, glass: null, size, map, picture: map.image }]]);
}

function lightsOf(...parts: BufferGeometry[]): Lamp[] {
  return ownLamps([lamp(TALL_AND_WIDE)], modelOf(...parts)).flatMap((lamps) => lamps ?? []);
}

describe("the light of a store's lamp", () => {
  beforeAll(async () => {
    vi.stubGlobal("ProgressEvent", Event);
    models = await readModels(JSON.stringify(gltf));
    vi.unstubAllGlobals();
  });

  it("shines before its model is there, whatever its proportions", () => {
    const sizes = [TALL_AND_WIDE, { width: 0.3, depth: 0.3, height: 2.5 }, { width: 0.5, depth: 0.5, height: 0.4 }];

    expect(sizes.map((size) => lampsOf(furnitureShape([lamp(size)], models)).length)).toStrictEqual([1, 1, 1]);
  });

  it("comes from the globes of its model, not from its heavy foot, and from three of them at most", () => {
    const foot = new BoxGeometry(0.28, 0.25, 0.28).translate(0, 0.125, 0);
    const globes = HEIGHTS.map((up, index) => new Vector3(itemAt(SIDEWAYS, index), up, 0));
    const balls = globes.map(({ x, y, z }) => new SphereGeometry(GLOBE, 24, 16).translate(x, y, z));
    const lights = lightsOf(foot, POLE, ...balls);
    const placed = globes.map(({ x, y }) => new Vector3(2, y, 1 - x));
    const farthest = lights.map(({ at }) => Math.min(...placed.map((globe) => globe.distanceTo(at))));

    expect(farthest).toHaveLength(3);
    expect(Math.max(...farthest)).toBeLessThan(GLOBE / 2);
  });

  it("shines even if nothing in its model looks like a shade", () => {
    expect(lightsOf(POLE)).toHaveLength(1);
  });
});
