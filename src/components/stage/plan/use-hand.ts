import { useMemo, useRef } from "react";
import type { RefObject } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { Level } from "../../../lib/house/level.ts";
import { pieceOn } from "../../../lib/plan/furniture/arrange.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { dragPiece } from "./drag-piece.ts";
import type { PieceDrag } from "./drag-piece.ts";
import type { HeldMarks } from "./mark-held.ts";
import { nextBelow } from "./shapes.ts";
import { useChanges } from "./use-changes.ts";
import type { Changes } from "./use-changes.ts";
import { useChosen } from "./use-chosen.ts";
import { useHandKeys } from "./use-hand-keys.ts";
import { useHold } from "./use-hold.ts";
import type { HoldOptions } from "./use-hold.ts";
import { useNewPiece } from "./use-new-piece.ts";
import type { NewPiece } from "./use-new-piece.ts";
import { useNudge } from "./use-nudge.ts";

export type Grasp = { id: string; grip: "body" | "handle"; below: string | null };
type Reached = { part: DOMStringMap; under: string[] };
export type Hand = Changes & {
  piece: ArrangedPiece | null;
  newPiece: NewPiece;
  isAdding: boolean;
  marks: HeldMarks;
  choose: (id: string) => void;
  reachFor: (reached: Reached) => Grasp | null;
  drag: (grasp: Grasp, from: Spot) => PieceDrag | null;
  letGo: () => void;
};
type HandOptions = Omit<HoldOptions, "marks" | "piece"> & {
  board: RefObject<HTMLElement | null>;
  level: Level;
  units: Units;
};

export function useHand({ board, level, units, ...options }: HandOptions): Hand {
  const { floor, arranging } = options;
  const outline = useRef<SVGGElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const marks = useMemo(() => ({ board, outline, tools }), [board]);
  const { piece, choose } = useChosen(options);
  const control = useHold({ ...options, marks, piece });
  const newPiece = useNewPiece({ ...options, board, level, coming: options.moves.coming });

  function chooseNext(id: string | null): void {
    if (id !== piece?.id) {
      control.putBack();
      choose(id);
    }
  }

  function reachFor({ part, under }: Reached): Grasp | null {
    if (piece && part["grab"] === "turn-piece") {
      return { id: piece.id, grip: "handle", below: null };
    }
    const top = pieceOn(floor, part["piece"]);
    if (top && piece && under.includes(piece.id)) {
      return { id: piece.id, grip: "body", below: nextBelow(under, piece.id) };
    }
    if (!arranging || !top) {
      return null;
    }
    chooseNext(top.id);
    return { id: top.id, grip: "body", below: null };
  }

  function letGo(): void {
    control.putBack();
    choose(null);
  }

  const changes = useChanges({ control, piece, arranging, letGo });
  useNudge({ control, piece, level, units, arranging });
  useHandKeys(piece !== null, {
    holdAlt: control.holdAlt,
    turn: (by) => changes.turn(by, false),
    remove: () => changes.remove(false),
    escape: () => (control.hold.current ? control.putBack() : letGo()),
  });

  return {
    ...changes,
    piece,
    newPiece,
    isAdding: newPiece.shown !== null,
    marks,
    choose: chooseNext,
    reachFor,
    drag: ({ id, grip }, from) => (piece?.id === id ? dragPiece(control, piece, grip, from) : null),
    letGo,
  };
}
