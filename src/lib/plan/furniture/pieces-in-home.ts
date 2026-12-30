import type { ArrangedPiece, Arrangement } from "../../arrangement.ts";
import { heightWhenHung, optionsOf } from "./appliances.ts";
import { builtInsOf } from "./built-ins.ts";
import type { ShownPiece } from "./catalog.ts";
import { countertopOn, countertopOver, heightWith } from "./countertops.ts";
import { pose } from "./poses.ts";

export function piecesInHome({ pieces }: Arrangement): ShownPiece[] {
  return pieces.map((piece) => toShownPiece(piece));
}

export function toShownPiece(piece: ArrangedPiece): ShownPiece {
  const { at, angle } = piece;
  if (piece.kind === "simple") {
    return pose(piece.type, at, angle);
  }
  if (piece.kind === "cabinet") {
    const { type, size, bottom, hinge, style } = piece;
    return {
      type: "cabinet",
      cabinet: type,
      hinge,
      style,
      at,
      angle,
      bottom,
      ...size,
      height: heightWith(countertopOn(piece), size.height),
      ...builtInsOf(piece),
    };
  }
  if (piece.kind === "appliance") {
    const { type, size, bottom, finish } = piece;
    const countertop = countertopOver(piece);
    return {
      type: "appliance",
      appliance: type,
      finish,
      at,
      angle,
      bottom,
      ...size,
      height: heightWith(countertop, heightWhenHung(piece)),
      ...optionsOf(type, piece),
      countertop,
    };
  }
  if (piece.kind === "fitted-shower") {
    const { size, entrance, fixedSide, frame, tile } = piece;
    return { type: "fitted-shower", entrance, fixedSide, frame, tile, at, angle, bottom: 0, ...size };
  }
  const { productId, title } = piece;
  return {
    type: "product",
    productId,
    title,
    at,
    angle,
    bottom: 0,
    ...piece.size,
    ...(piece.look && { look: piece.look }),
  };
}
