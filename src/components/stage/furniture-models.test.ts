import { Vector3 } from "three";
import type { BufferGeometry } from "three";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import gltf from "../../../public/furniture/models.json";
import { FINISH_NAMES } from "../../lib/finishes.ts";
import { itemAt } from "../../lib/item-at.ts";
import { cornersOf, footprint } from "../../lib/plan/box.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import { FURNITURE, FURNITURE_TYPES } from "../../lib/plan/furniture/catalog.ts";
import { furnish } from "../../lib/plan/furniture/furnish.ts";
import { boundsOf } from "../../lib/plan/geometry.ts";
import { samplePlan } from "../../lib/sample.ts";
import { furnitureShape, readModels } from "./furniture-models.ts";
import type { FurnitureModels } from "./furniture-models.ts";

const pieces = furnish(buildPlan(samplePlan));
let models: FurnitureModels = new Map();

const range = (count: number) => Array.from({ length: count }, (_, index) => index);

function boxOf(shape: BufferGeometry) {
  const position = shape.getAttribute("position");
  const corners = range(position.count);
  const heights = corners.map((corner) => position.getY(corner));
  return {
    ...boundsOf(corners.map((corner) => ({ x: position.getX(corner), z: position.getZ(corner) }))),
    lowest: Math.min(...heights),
    highest: Math.max(...heights),
  };
}

function modelOf(type: (typeof FURNITURE_TYPES)[number]): BufferGeometry {
  return itemAt(
    [models.get(type)].filter((model) => model !== undefined),
    0,
  );
}

function largestDifference(one: Record<string, number>, other: Record<string, number>): number {
  return Math.max(...Object.keys(other).map((key) => Math.abs((one[key] ?? Infinity) - (other[key] ?? 0))));
}

function textureStretch(shape: BufferGeometry): number {
  const sidesOf = (name: string) => {
    const corners = pointsIn(shape, name);
    return corners.map((corner, index) => corner.distanceTo(itemAt(corners, index % 3 === 2 ? index - 2 : index + 1)));
  };
  const laid = sidesOf("uv");
  return Math.max(...sidesOf("position").map((side, index) => Math.abs(side - itemAt(laid, index))));
}

function textureShift(one: BufferGeometry, other: BufferGeometry): number {
  const others = pointsIn(other, "uv");
  return Math.max(...pointsIn(one, "uv").map((spot, index) => spot.distanceTo(itemAt(others, index))));
}

function pointsIn(shape: BufferGeometry, name: string): Vector3[] {
  const { array, itemSize, count } = shape.getAttribute(name);
  return range(count).map((index) =>
    new Vector3(...array.slice(index * itemSize, (index + 1) * itemSize)).setZ(
      itemSize === 2 ? 0 : (array[index * itemSize + 2] ?? 0),
    ),
  );
}

describe("furniture models", () => {
  beforeAll(async () => {
    vi.stubGlobal("ProgressEvent", Event);
    models = await readModels(JSON.stringify(gltf));
  });

  afterAll(() => vi.unstubAllGlobals());

  it("are the size the layout counts on, standing on the floor", () => {
    const wrongSize = FURNITURE_TYPES.filter((type) => {
      const { width, depth, height } = FURNITURE[type];
      const [right, bottom] = [width / 2, depth / 2];
      const wanted = { left: -right, right, top: -bottom, bottom, lowest: 0, highest: height };
      return largestDifference(boxOf(modelOf(type)), wanted) >= 0.01;
    });

    expect(wrongSize).toStrictEqual([]);
  });

  it("keeps what each part is made of, so a washbasin has a ceramic basin and metal taps", () => {
    const finish = furnitureShape([{ ...itemAt(pieces, 0), type: "washbasin" }], models).getAttribute("finish");
    const finishes = new Set(range(finish.count).map((corner) => FINISH_NAMES[finish.getX(corner)]));

    expect(finishes).toStrictEqual(new Set(["ceramic", "metal"]));
  });

  it("puts each piece where the layout says", () => {
    const differences = pieces.flatMap((piece) => {
      const shown = boxOf(furnitureShape([piece], models));
      const wanted = boundsOf(cornersOf(footprint(piece)));
      return [
        Math.abs(shown.left - wanted.left) + Math.abs(shown.right - wanted.right),
        Math.abs(shown.top - wanted.top) + Math.abs(shown.bottom - wanted.bottom),
      ];
    });

    expect(Math.max(...differences)).toBeLessThan(0.02);
  });

  it("turns pieces the right way, so a bed turned a quarter left has its pillows towards -x", () => {
    const bed = itemAt(
      pieces.filter(({ type }) => type === "double-bed"),
      0,
    );
    const shape = furnitureShape([{ ...bed, at: { x: 0, z: 0 }, angle: Math.PI / 2 }], models);
    const position = shape.getAttribute("position");
    const pillows = range(position.count).filter((corner) => position.getY(corner) > 0.74);

    expect(pillows.length).toBeGreaterThan(0);
    expect(Math.max(...pillows.map((corner) => position.getX(corner)))).toBeLessThan(-0.8);
  });

  it("lays textures in metres, which stay with a piece when it's turned", () => {
    const at = { x: 1, z: 2 };
    const block = { type: "product" as const, width: 2.4, depth: 0.5, height: 1.9, at, angle: 0 };
    const straight = [...FURNITURE_TYPES.map((type) => ({ type, ...FURNITURE[type], at, angle: 0 })), block];
    const wrong = straight.filter((piece) => {
      const before = furnitureShape([piece], models);
      const turned = furnitureShape([{ ...piece, angle: 0.7 }], models);
      return Math.max(textureStretch(turned), textureShift(before, turned)) > 0.001;
    });

    expect(wrong).toStrictEqual([]);
  });

  it("draws a product as a block of its true size, in one shape with the rest", () => {
    const size = { width: 2.4, depth: 0.5, height: 1.9 };
    const block = { type: "product" as const, at: { x: 1, z: 2 }, angle: Math.PI / 2, ...size };
    const wanted = { left: 0.75, right: 1.25, top: 0.8, bottom: 3.2, lowest: 0, highest: 1.9 };
    const alone = furnitureShape([block], models).getAttribute("position").count;
    const others = furnitureShape(pieces, models).getAttribute("position").count;

    expect(largestDifference(boxOf(furnitureShape([block], models)), wanted)).toBeLessThan(0.001);
    expect(furnitureShape([...pieces, block], models).getAttribute("position").count).toBe(others + alone);
  });
});
