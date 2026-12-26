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
const MOST_TRIANGLES = 20_000;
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
    const block = {
      type: "product" as const,
      productId: "store:1",
      title: "Piece",
      width: 2.4,
      depth: 0.5,
      height: 1.9,
      at,
      angle: 0,
    };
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
    const block = {
      type: "product" as const,
      productId: "store:1",
      title: "Piece",
      at: { x: 1, z: 2 },
      angle: Math.PI / 2,
      ...size,
    };
    const wanted = { left: 0.75, right: 1.25, top: 0.8, bottom: 3.2, lowest: 0, highest: 1.9 };
    const alone = furnitureShape([block], models).getAttribute("position").count;
    const others = furnitureShape(pieces, models).getAttribute("position").count;

    expect(largestDifference(boxOf(furnitureShape([block], models)), wanted)).toBeLessThan(0.001);
    expect(furnitureShape([...pieces, block], models).getAttribute("position").count).toBe(others + alone);
  });

  it("draws a store's bed, sofa and shelves as furniture, at their own size and in their own colour", () => {
    const at = { x: 0, z: 0 };
    const products = [
      { width: 1.7, depth: 2.18, height: 0.8, look: { category: "bed", color: "#ff0000" } },
      { width: 2.03, depth: 0.97, height: 0.89, look: { category: "sofa", color: "#ff0000" } },
      { width: 2.39, depth: 0.32, height: 1.98, look: { category: "bookcase", color: "#ff0000" } },
    ];
    const drawn = products.map((product) => {
      const shape = furnitureShape(
        [{ type: "product", productId: "store:1", title: "Piece", at, angle: 0, ...product }],
        models,
      );
      const [right, bottom] = [product.width / 2, product.depth / 2];
      const wanted = { left: -right, right, top: -bottom, bottom, lowest: 0, highest: product.height };
      const reds = pointsIn(shape, "color").filter(({ x, y, z }) => Math.max(x - 255, y, z) === 0);
      return {
        isModel: shape.getAttribute("position").count > 36,
        isRed: reds.length > 0,
        isTrueSize: largestDifference(boxOf(shape), wanted) < 0.02,
      };
    });

    expect(drawn).toStrictEqual(products.map(() => ({ isModel: true, isRed: true, isTrueSize: true })));
  });

  it("draws the other store furniture at its listed size, within the triangle limit and never as a block", () => {
    const products: [string, string, [number, number, number]][] = [
      ["bed", "Canopy Bed", [1.68, 2.18, 2.13]],
      ["bed", "Bed in Performance Velvet", [2.1, 2.3, 1.1]],
      ["bed", "Low Bed", [1.14, 2.18, 0.19]],
      ["dining-table", "Round Pedestal Table", [1.4, 1.4, 0.75]],
      ["outdoor-table", "Table", [2.4, 1, 0.74]],
      ["coffee-table", "Oval Drum Table", [1.2, 0.7, 0.3]],
      ["desk", "Desk", [1.4, 0.6, 0.76]],
      ["bookcase", "Open Shelf", [6, 0.32, 3]],
      ["bookcase", "Wall Shelf", [0.9, 0.25, 0.04]],
      ["bookcase", "Bookcase", [0.8, 0.35, 1.9]],
      ["dresser", "6-Drawer Dresser", [1.5, 0.5, 0.8]],
      ["tv-stand", "Media Console", [2, 0.45, 0.5]],
      ["wardrobe", "Armoire", [1, 0.6, 2]],
      ["stool", "Round Leather Stool", [0.4, 0.4, 0.65]],
      ["stool", "Counter Stool", [0.45, 0.5, 0.95]],
      ["bench", "Slat Bench", [1.4, 0.4, 0.45]],
      ["rug", "Rug", [2.4, 3, 0.002]],
      ["rug", "Round Rug with Border", [2, 2, 0.012]],
    ];
    const drawn = products.map(([category, title, [width, depth, height]]) => {
      const look = { category, color: "#ff0000" };
      const place = { at: { x: 0, z: 0 }, angle: 0 };
      const shape = furnitureShape(
        [{ type: "product", productId: "store:1", title, width, depth, height, look, ...place }],
        models,
      );
      const [right, bottom] = [width / 2, depth / 2];
      const wanted = { left: -right, right, top: -bottom, bottom, lowest: 0, highest: height };
      const { count, array } = shape.getAttribute("position");
      return {
        title,
        isWhole: array.every((part) => Number.isFinite(part)),
        isModel: count > 36,
        isLight: count / 3 < MOST_TRIANGLES,
        isTrueSize: largestDifference(boxOf(shape), wanted) < 0.001,
      };
    });

    expect(drawn).toStrictEqual(
      products.map(([, title]) => ({ title, isWhole: true, isModel: true, isLight: true, isTrueSize: true })),
    );
  });

  it("draws the products we modelled ourselves at their own size", () => {
    const place = { type: "product" as const, at: { x: 0, z: 0 }, angle: 0 };
    const chair = {
      ...place,
      productId: "medley:1",
      title: "Clara Swivel Chair - Performance Velvet",
      width: 0.86,
      depth: 0.86,
      height: 0.76,
    };
    const wanted = { left: -0.43, right: 0.43, top: -0.43, bottom: 0.43, lowest: 0, highest: 0.76 };
    const position = furnitureShape([chair], models).getAttribute("position");

    expect(position.count).toBeGreaterThan(1000);
    expect(position.array.every((part) => Number.isFinite(part))).toBe(true);
    expect(largestDifference(boxOf(furnitureShape([chair], models)), wanted)).toBeLessThan(0.001);
  });

  it("keeps our own models from products with a similar name", () => {
    const place = { type: "product" as const, at: { x: 0, z: 0 }, angle: 0, width: 0.7, depth: 1, height: 0.85 };
    const modelled = [
      ["burrow", "Airmail Chair"],
      ["burrow", "Airmail Chair with Ottoman"],
      ["burrow", "Vesper Ottoman"],
      ["burrow", "The Felix Chair"],
      ["maiden-home", "The Trivena Coffee Table"],
    ].filter(([store = "", title = ""]) => {
      const shape = furnitureShape([{ ...place, productId: `${store}:1`, title }], models);
      return shape.getAttribute("position").count > 36;
    });

    expect(modelled).toStrictEqual([["burrow", "Airmail Chair"]]);
  });
});
