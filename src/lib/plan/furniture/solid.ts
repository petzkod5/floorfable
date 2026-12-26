import { footprint } from "../box.ts";
import type { Barrier } from "../walk.ts";
import type { Block } from "../wall-gaps.ts";
import { isRug } from "./catalog.ts";
import type { Standing } from "./catalog.ts";

export function furnitureBarriers(pieces: Standing[]): Barrier[] {
  return pieces
    .filter((piece) => !isRug(piece))
    .map((piece) => {
      const { at, along, width, depth } = footprint(piece);
      const x = (along.x * width) / 2;
      const z = (along.z * width) / 2;
      return {
        start: { x: at.x - x, z: at.z - z },
        end: { x: at.x + x, z: at.z + z },
        length: width,
        halfThickness: depth / 2,
      };
    });
}

export function furnitureBlocks(pieces: Standing[]): Block[] {
  return pieces.map((piece) => {
    const { at, along, width, depth } = footprint(piece);
    return {
      origin: at,
      along,
      from: -width / 2,
      to: width / 2,
      bottom: 0,
      top: piece.height,
      halfThickness: depth / 2,
    };
  });
}
