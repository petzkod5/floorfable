import type { ArrangedPiece } from "../../arrangement.ts";
import type { StoreOption, StoreProduct } from "../../store-furniture.ts";
import { optionsOf } from "./appliances.ts";
import type { Appliance } from "./appliances.ts";
import type { Cabinet } from "./cabinets.ts";
import type { FurnitureType } from "./catalog.ts";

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

export function newCabinetPiece({ type, size, bottom, hinge, style }: Cabinet): ArrangedPiece {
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
  };
}

export function newAppliancePiece({ type, size, bottom, finish, top, hinge }: Appliance): ArrangedPiece {
  return {
    id: crypto.randomUUID(),
    kind: "appliance",
    type,
    size,
    bottom,
    finish,
    ...optionsOf(type, { top, hinge }),
    at: { x: 0, z: 0 },
    angle: 0,
    placedBy: "person",
  };
}

export function copyOf(piece: ArrangedPiece): ArrangedPiece {
  return { ...piece, id: crypto.randomUUID(), placedBy: "person" };
}
