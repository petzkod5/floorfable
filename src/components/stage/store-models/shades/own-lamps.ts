import { Vector3 } from "three";

import { isLamp } from "../../../../lib/plan/furniture/catalog.ts";
import type { ShownPiece, ShownProduct } from "../../../../lib/plan/furniture/catalog.ts";
import { clamp } from "../../../../lib/plan/geometry.ts";
import { radiusInProduct, STRENGTH_PER_METER } from "../../lamps.ts";
import type { Lamp } from "../../lamps.ts";
import type { StoreModel, StoreModels } from "../store-model.ts";
import { fewerLamps } from "./fewer-lamps.ts";
import { shadesOf } from "./model-shades.ts";

type Furnishing = { pieces: ShownPiece[][]; own: StoreModels };

const WEAKEST = 0.6;
const STRONGEST = 2.5;
const UP = new Vector3(0, 1, 0);

export function ownLamps(pieces: ShownPiece[], own: StoreModels): (Lamp[] | null)[] {
  return pieces.map((piece) => {
    const model = lampModelOf(piece, own);
    return model && piece.type === "product" ? lampsIn(piece, model) : null;
  });
}

export function hasSameLampModels(one: Furnishing, other: Furnishing): boolean {
  return (
    one.own === other.own ||
    other.pieces.flat().every((piece) => lampModelOf(piece, one.own) === lampModelOf(piece, other.own))
  );
}

function lampModelOf(piece: ShownPiece, own: StoreModels): StoreModel | null {
  return piece.type === "product" && isLamp(piece) ? (own.get(piece.productId) ?? null) : null;
}

function lampsIn(piece: ShownProduct, { shape, size }: StoreModel): Lamp[] | null {
  const scale = new Vector3(piece.width, piece.height, piece.depth).divide(size);
  const lamps = shadesOf(shape).map((shade): Lamp => {
    const drawn = shade.size.clone().multiply(scale);
    return {
      at: shade.at
        .clone()
        .multiply(scale)
        .applyAxisAngle(UP, piece.angle)
        .add(new Vector3(piece.at.x, 0, piece.at.z)),
      radius: radiusInProduct(drawn.length() / 2),
      strength: ((drawn.x + drawn.y + drawn.z) / 3) * STRENGTH_PER_METER,
    };
  });
  const total = lamps.reduce((sum, { strength }) => sum + strength, 0);
  const wanted = clamp(total, WEAKEST, STRONGEST);
  return lamps.length > 0
    ? fewerLamps(lamps.map((lamp) => ({ ...lamp, strength: (lamp.strength / total) * wanted })))
    : null;
}
