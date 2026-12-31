import type { Place } from "../../lib/plan/furniture/arrange.ts";
import { createComingPieces } from "./coming-piece.ts";
import type { ComingPieces } from "./coming-piece.ts";

export type PieceMove = Place & { floor: number; index: number; bottom?: number; isHidden?: boolean };
type Listener = (move: PieceMove) => void;
export type PieceMoves = { coming: ComingPieces; tell: Listener; subscribe: (listener: Listener) => () => void };

export function createPieceMoves(): PieceMoves {
  const listeners = new Set<Listener>();
  return {
    coming: createComingPieces(),
    tell: (move) => {
      for (const listener of listeners) {
        listener(move);
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
