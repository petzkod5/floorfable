import type { Place } from "../../lib/plan/furniture/arrange.ts";

export type PieceMove = Place & { floor: number; index: number };
type Listener = (move: PieceMove) => void;
export type PieceMoves = { tell: Listener; subscribe: (listener: Listener) => () => void };

export function createPieceMoves(): PieceMoves {
  const listeners = new Set<Listener>();
  return {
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
