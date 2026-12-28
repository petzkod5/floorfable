import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { describeTurn, nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { copyOf } from "../../../lib/plan/furniture/new-piece.ts";
import type { Arranging } from "./arranging.ts";
import type { HoldControl } from "./use-hold.ts";

export type Changes = {
  turn: (by: number, isPointed: boolean) => void;
  remove: (isPointed: boolean) => void;
  duplicate: (isPointed: boolean) => void;
  swap: () => void;
};
type ChangeOptions = {
  control: HoldControl;
  piece: ArrangedPiece | null;
  arranging: Arranging | null;
  letGo: () => void;
};

export function useChanges({ control, piece, arranging, letGo }: ChangeOptions): Changes {
  const { hold, take, drop, dropSoon } = control;

  function turn(by: number, isPointed: boolean): void {
    const held = hold.current ?? (piece && take(piece, "turns"));
    held?.show({ angle: held.wanted().angle + by });
    if (!piece || held?.grip !== "turns") {
      return;
    }
    if (!held.isGood()) {
      dropSoon();
      return;
    }
    drop();
    if (!isPointed) {
      arranging?.onSay(describeTurn(piece, held.wanted().angle, arranging.units));
    }
  }

  function remove(isPointed: boolean): void {
    letGo();
    if (piece && arranging?.onArrange({ kind: "remove", id: piece.id }) === true && !isPointed) {
      arranging.onSay(`Removed the ${nameOf(piece, arranging.units)}`);
    }
  }

  function duplicate(isPointed: boolean): void {
    if (piece && isPointed) {
      arranging?.onPickUp(copyOf(piece));
    } else if (piece) {
      arranging?.onAddNearby(copyOf(piece), piece.angle);
    }
  }

  function swap(): void {
    if (piece) {
      arranging?.onSwap(piece);
    }
  }

  return { turn, remove, duplicate, swap };
}
