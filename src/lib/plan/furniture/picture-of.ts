import type { ArrangedPiece } from "../../arrangement.ts";
import { publicUrl } from "../../public-url.ts";
import type { ApplianceType } from "./appliances.ts";
import type { CabinetType } from "./cabinets.ts";
import type { FurnitureType } from "./catalog.ts";

export const PICTURE_SIZE = { width: 320, height: 240 };

export function pictureOf(type: FurnitureType): string {
  return publicUrl(`/furniture/pictures/${type}.webp`);
}

export function pictureOfCabinet(type: CabinetType): string {
  return publicUrl(`/furniture/pictures/cabinet-${type}.webp`);
}

export function pictureOfAppliance(type: ApplianceType): string {
  return publicUrl(`/furniture/pictures/appliance-${type}.webp`);
}

export function pictureOfPiece(piece: Exclude<ArrangedPiece, { kind: "product" }>): string {
  if (piece.kind === "simple") {
    return pictureOf(piece.type);
  }
  return piece.kind === "cabinet" ? pictureOfCabinet(piece.type) : pictureOfAppliance(piece.type);
}
