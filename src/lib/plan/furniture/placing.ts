import { itemAt } from "../../item-at.ts";
import { distance } from "../geometry.ts";
import type { Room } from "../model.ts";
import type { Piece } from "./catalog.ts";
import type { Layout } from "./layout.ts";

export type ScoredPlace = { piece: Piece; score: number };
export type ScoredGroup = { pieces: Piece[]; score: number };

const MOST_TRIES = 16;
const SAME_PLACE = 0.35;

export function addTogether(layout: Layout, pieces: Piece[], room: Room): boolean {
  return pieces.every((piece) => layout.fits(piece, room)) && layout.tryToPlace(pieces);
}

export function addBest(layout: Layout, places: ScoredPlace[]): Piece | null {
  const group = addBestGroup(
    layout,
    places.map(({ piece, score }) => ({ pieces: [piece], score })),
  );
  return group ? itemAt(group.pieces, 0) : null;
}

export function addBestGroup<Group extends ScoredGroup>(layout: Layout, groups: Group[]): Group | null {
  const failed: Piece[][] = [];
  for (const group of groups.toSorted((first, second) => second.score - first.score)) {
    if (failed.some((pieces) => areInSamePlaces(pieces, group.pieces))) {
      continue;
    }
    if (layout.tryToPlace(group.pieces)) {
      return group;
    }
    failed.push(group.pieces);
    if (failed.length === MOST_TRIES) {
      return null;
    }
  }
  return null;
}

function areInSamePlaces(pieces: Piece[], others: Piece[]): boolean {
  return pieces.every((piece, index) => {
    const other = others[index];
    return other !== undefined && piece.angle === other.angle && distance(piece.at, other.at) < SAME_PLACE;
  });
}
