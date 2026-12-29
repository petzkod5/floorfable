import { randomUUID } from "node:crypto";

import type { ArrangedPiece } from "../../src/lib/arrangement.ts";
import type { NewFable } from "../../src/lib/fable.ts";
import { savedFableReplySchema } from "../../src/lib/fable.ts";
import type { RawPlan } from "../../src/lib/plan/schema.ts";
import { box, pictureSize, sketchFrom } from "../../src/lib/sample-sketch.ts";
import type { Feet } from "../../src/lib/sample-sketch.ts";
import { storeProductReplySchema } from "../../src/lib/store-furniture.ts";
import type { StoreProduct } from "../../src/lib/store-furniture.ts";
import { ask } from "../try-compose/ask.ts";
import type { Visitor } from "../try-compose/ask.ts";
import { placeCabinets } from "./place-cabinets.ts";
import { placeProducts } from "./place-products.ts";

const SIZE: Feet = [60, 36];
const METERS_PER_FOOT = 0.3048;
const WALL = 0.3;
const HALF_A_WALL = 0.1016;

type Furnished = { title: string; pieces: ArrangedPiece[] };

export async function withProducts(visitor: Visitor, ids: readonly string[]): Promise<Furnished> {
  const products = await Promise.all(ids.map(async (id) => findProduct(visitor, id)));
  const [width, depth] = SIZE;
  const floor = { width: width * METERS_PER_FOOT - WALL, depth: depth * METERS_PER_FOOT - WALL };
  return { title: `${products.length} products`, pieces: placeProducts(products, floor) };
}

export function withCabinets(count: number): Furnished {
  const [, depth] = SIZE;
  const northWall = (-depth * METERS_PER_FOOT) / 2 + HALF_A_WALL;
  return { title: `${count} cabinets`, pieces: placeCabinets(count, northWall) };
}

export async function saveHome(visitor: Visitor, { title, pieces }: Furnished): Promise<string> {
  const id = randomUUID();
  const home: NewFable = {
    id,
    copyOf: null,
    saveId: randomUUID(),
    taken: [],
    title,
    plan: sketchHall(),
    arrangement: { version: 1, pieces },
    picture: { drawn: randomUUID() },
    ...pictureSize(SIZE),
    house: null,
    settings: { units: "m", sun: { on: false, settings: null }, paint: [], flooring: [] },
  };
  const response = await ask("/api/fables", {
    method: "POST",
    headers: { ...visitor, "content-type": "application/json" },
    body: JSON.stringify(home),
  });
  return savedFableReplySchema.parse(await response.json()).id;
}

export async function deleteHome(visitor: Visitor, id: string): Promise<void> {
  await ask(`/api/fables/${id}`, { method: "DELETE", headers: visitor });
}

async function findProduct(visitor: Visitor, id: string): Promise<StoreProduct> {
  const response = await ask(`/api/furniture/product?id=${encodeURIComponent(id)}`, { headers: visitor });
  return storeProductReplySchema.parse(await response.json()).product;
}

function sketchHall(): RawPlan {
  const { outerWall, opening, room, span } = sketchFrom([0, 0]);
  const [width, depth] = SIZE;
  return {
    problem: null,
    dimensions: [span(width, [0, 0], [width, 0]), span(depth, [0, 0], [0, depth])],
    estimated_width_meters: null,
    walls: [
      outerWall([0, 0], [width, 0]),
      outerWall([width, 0], SIZE),
      outerWall(SIZE, [0, depth]),
      outerWall([0, depth], [0, 0]),
    ],
    openings: [
      opening("door", [28, depth], [31, depth]),
      opening("window", [6, 0], [14, 0]),
      opening("window", [26, 0], [34, 0]),
      opening("window", [46, 0], [54, 0]),
      opening("window", [0, 12], [0, 24]),
      opening("window", [width, 12], [width, 24]),
      opening("window", [8, depth], [18, depth]),
      opening("window", [42, depth], [52, depth]),
    ],
    rooms: [room("Living room", "living", ...box(0, 0, width, depth))],
    stairs: [],
    notes: [],
  };
}
