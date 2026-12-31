import type { Place } from "../../lib/plan/furniture/arrange.ts";
import { Listeners } from "../listeners.ts";
import { createComingPieces } from "./coming-piece.ts";
import type { ComingPieces } from "./coming-piece.ts";

export type PieceMove = Place & { floor: number; index: number; bottom?: number; isHidden?: boolean };
type Listener = (move: PieceMove) => void;
export type PieceMoves = { coming: ComingPieces; tell: Listener; subscribe: (listener: Listener) => () => void };

export function createPieceMoves(): PieceMoves {
  const { tell, subscribe } = new Listeners<[PieceMove]>();
  return { coming: createComingPieces(), tell, subscribe };
}
