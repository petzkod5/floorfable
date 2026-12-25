import { useMemo, useRef } from "react";
import type { RefObject } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { pieceOn } from "../../../lib/plan/furniture/arrange.ts";
import { copyOf } from "../../../lib/plan/furniture/new-piece.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { dragPiece } from "./drag-piece.ts";
import type { PieceDrag } from "./drag-piece.ts";
import type { HeldMarks } from "./mark-held.ts";
import { useChosen } from "./use-chosen.ts";
import { useHandKeys } from "./use-hand-keys.ts";
import { useHold } from "./use-hold.ts";
import type { HoldOptions } from "./use-hold.ts";
import { useNewPiece } from "./use-new-piece.ts";
import type { NewPiece } from "./use-new-piece.ts";

export type Grasp = { id: string; grip: "body" | "handle" };
export type Hand = {
  piece: ArrangedPiece | null;
  newPiece: NewPiece;
  isAdding: boolean;
  marks: HeldMarks;
  reachFor: (part: DOMStringMap) => Grasp | null;
  drag: (grasp: Grasp, from: Spot) => PieceDrag | null;
  turn: (by: number) => void;
  remove: () => void;
  duplicate: () => void;
  letGo: () => void;
};
type HandOptions = Omit<HoldOptions, "marks" | "piece"> & { board: RefObject<HTMLElement | null> };

export function useHand({ board, ...options }: HandOptions): Hand {
  const { floor, arranging } = options;
  const outline = useRef<SVGGElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const marks = useMemo(() => ({ board, outline, tools }), [board]);
  const { piece, choose } = useChosen(options);
  const control = useHold({ ...options, marks, piece });
  const { hold, take, drop, dropSoon, putBack, snap } = control;
  const newPiece = useNewPiece({ ...options, board, coming: options.moves.coming });

  function reachFor({ grab, piece: id }: DOMStringMap): Grasp | null {
    const isHandle = grab === "turn-piece";
    const target = isHandle ? piece : pieceOn(floor, id);
    if (!arranging || !target) {
      return null;
    }
    if (target !== piece) {
      putBack();
      choose(target.id);
    }
    return { id: target.id, grip: isHandle ? "handle" : "body" };
  }

  function drag({ id, grip }: Grasp, from: Spot): PieceDrag | null {
    return piece?.id === id ? dragPiece(control, piece, grip, from) : null;
  }

  function turn(by: number): void {
    const held = hold.current ?? (piece && take(piece, "keys"));
    held?.show({ angle: held.wanted().angle + by });
    if (held?.grip === "keys") {
      (held.isGood() ? drop : dropSoon)();
    }
  }

  function letGo(): void {
    putBack();
    choose(null);
  }

  function remove(): void {
    letGo();
    if (piece) {
      arranging?.onArrange({ kind: "remove", id: piece.id });
    }
  }

  useHandKeys(piece !== null, { snap, turn, remove, escape: () => (hold.current ? putBack() : letGo()) });

  return {
    piece,
    newPiece,
    isAdding: newPiece.shown !== null,
    marks,
    reachFor,
    drag,
    turn,
    remove,
    duplicate: () => {
      if (piece) {
        arranging?.onPickUp(copyOf(piece));
      }
    },
    letGo,
  };
}
