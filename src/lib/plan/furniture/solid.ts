import { footprint } from "../box.ts";
import { barrierOf } from "../walk.ts";
import type { Barrier } from "../walk.ts";
import type { Block } from "../wall-gaps.ts";
import { blocksTheWay } from "./catalog.ts";
import type { Standing } from "./catalog.ts";

export function furnitureBarriers(pieces: Standing[]): Barrier[] {
  return pieces.filter((piece) => blocksTheWay(piece)).map((piece) => barrierOf(footprint(piece)));
}

export function furnitureBlocks(pieces: Standing[]): Block[] {
  return pieces.map((piece) => {
    const { at, along, width, depth } = footprint(piece);
    return {
      origin: at,
      along,
      from: -width / 2,
      to: width / 2,
      bottom: piece.bottom,
      top: piece.bottom + piece.height,
      halfThickness: depth / 2,
    };
  });
}
