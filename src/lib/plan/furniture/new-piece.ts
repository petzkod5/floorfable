import type { ArrangedPiece } from "../../arrangement.ts";
import type { StoreOption, StoreProduct } from "../../store-furniture.ts";
import { optionsOf } from "./appliances.ts";
import type { Appliance } from "./appliances.ts";
import { fitBuiltIns } from "./built-ins.ts";
import type { Cabinet } from "./cabinets.ts";
import type { FurnitureType } from "./catalog.ts";
import type { Shower } from "./showers.ts";

export function newPiece(type: FurnitureType): ArrangedPiece {
  return { id: crypto.randomUUID(), kind: "simple", type, at: { x: 0, z: 0 }, angle: 0, placedBy: "person" };
}

export function newProductPiece({ id, title, category }: StoreProduct, option: StoreOption): ArrangedPiece {
  return {
    id: crypto.randomUUID(),
    kind: "product",
    productId: id,
    optionId: option.id,
    title,
    size: option.size,
    look: { category, color: null },
    at: { x: 0, z: 0 },
    angle: 0,
    placedBy: "person",
  };
}

export function newCabinetPiece(cabinet: Cabinet): ArrangedPiece {
  const { type, size, bottom, hinge, style, ...builtIns } = fitBuiltIns(cabinet);
  return {
    id: crypto.randomUUID(),
    kind: "cabinet",
    type,
    size,
    bottom,
    hinge,
    style,
    at: { x: 0, z: 0 },
    angle: 0,
    placedBy: "person",
    ...builtIns,
  };
}

export function newAppliancePiece({ type, size, bottom, finish, ...options }: Appliance): ArrangedPiece {
  return {
    id: crypto.randomUUID(),
    kind: "appliance",
    type,
    size,
    bottom,
    finish,
    ...optionsOf(type, options),
    at: { x: 0, z: 0 },
    angle: 0,
    placedBy: "person",
  };
}

export function newShowerPiece({ size, entrance, fixedSide, frame, tile, bench }: Shower): ArrangedPiece {
  return {
    id: crypto.randomUUID(),
    kind: "fitted-shower",
    size,
    entrance,
    fixedSide,
    frame,
    tile,
    ...(bench && { bench }),
    at: { x: 0, z: 0 },
    angle: 0,
    placedBy: "person",
  };
}

export function copyOf(piece: ArrangedPiece): ArrangedPiece {
  return { ...piece, id: crypto.randomUUID(), placedBy: "person" };
}
