import { facing, footprint, overlaps, wallBox } from "../box.ts";
import type { Box } from "../box.ts";
import type { Wall } from "../model.ts";
import { away } from "../path.ts";
import { depthOfNeighbors, isCorner } from "./cabinets.ts";
import type { CountertopSide, ShownPiece } from "./catalog.ts";
import { hasCountertop, isSameTop } from "./countertop-rows.ts";
import type { Topped } from "./countertop-rows.ts";
import { withItsFillers } from "./filler-outline.ts";

type Strip = { x: number; z: number; width: number; depth: number };

const BESIDE = 0.01;
const AT_THE_ENDS = 0.02;

export function withCoveredSides(pieces: ShownPiece[], walls: Wall[]): ShownPiece[] {
  const boxes = walls.map((wall) => wallBox(wall));
  const others = pieces.filter((piece) => hasCountertop(piece));
  return pieces.map((piece) => {
    if (!hasCountertop(piece)) {
      return piece;
    }
    const level = others.filter((other) => other !== piece && isSameTop(piece, other));
    const [, ...fillers] = withItsFillers(piece);
    const beside = level.flatMap((other) => withItsFillers(other));
    return { ...piece, coveredSides: coveredSides(piece, [...boxes, ...fillers, ...beside]) };
  });
}

function coveredSides(piece: Topped, beside: Box[]): CountertopSide[] {
  const { back, right, front, left } = stripsBeside(piece);
  const isCovered = (strip: Strip): boolean => beside.some((box) => overlaps(placed(strip, piece), box));
  const sides: [CountertopSide, Strip][] = [
    ["back", back],
    ["right", right],
    ["front", front],
    ["left", left],
  ];
  return sides.filter(([, strip]) => isCovered(strip)).map(([side]) => side);
}

function stripsBeside(piece: Topped): Record<CountertopSide, Strip> {
  const { width, depth } = piece;
  const isAtCorner = piece.type === "cabinet" && isCorner(piece.cabinet);
  const [wide, deep] = isAtCorner ? [depthOfNeighbors(piece.cabinet), depthOfNeighbors(piece.cabinet)] : [width, depth];
  const [toSide, toFront] = [(width + BESIDE) / 2, (depth + BESIDE) / 2];
  return {
    back: { x: 0, z: -toFront, width: width - AT_THE_ENDS * 2, depth: BESIDE },
    right: { x: toSide, z: (deep - depth) / 2, width: BESIDE, depth: deep - AT_THE_ENDS * 2 },
    front: { x: (wide - width) / 2, z: toFront, width: wide - AT_THE_ENDS * 2, depth: BESIDE },
    left: { x: -toSide, z: 0, width: BESIDE, depth: depth - AT_THE_ENDS * 2 },
  };
}

function placed({ x, z, width, depth }: Strip, piece: Topped): Box {
  const { along } = footprint(piece);
  return { at: away(away(piece.at, along, x), facing(piece.angle), z), along, width, depth };
}
