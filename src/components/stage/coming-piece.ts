import type { Place } from "../../lib/plan/furniture/arrange.ts";
import type { ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import type { Verdict } from "./plan/take-hold.ts";

export type ComingPiece = {
  floor: number;
  piece: ShownPiece;
  place: Place;
  verdict: Verdict | null;
  isPlaced: boolean;
};
export type ComingPieces = {
  get: () => ComingPiece | null;
  show: (coming: Omit<ComingPiece, "isPlaced">) => void;
  place: () => void;
  putAway: () => void;
  takeOver: () => void;
  subscribe: (listener: () => void) => () => void;
};

export function createComingPieces(): ComingPieces {
  let now: ComingPiece | null = null;
  const listeners = new Set<() => void>();

  function change(next: ComingPiece | null): void {
    now = next;
    for (const listener of listeners) {
      listener();
    }
  }

  return {
    get: () => now,
    show: (coming) => change({ ...coming, isPlaced: false }),
    place: () => {
      now &&= { ...now, isPlaced: true };
    },
    putAway: () => {
      if (now?.isPlaced === false) {
        change(null);
      }
    },
    takeOver: () => {
      if (now?.isPlaced === true) {
        change(null);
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
