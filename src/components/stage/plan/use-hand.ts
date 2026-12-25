import { useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { pieceOn } from "../../../lib/plan/furniture/arrange.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { dragPiece } from "./drag-piece.ts";
import type { PieceDrag } from "./drag-piece.ts";
import type { HeldMarks } from "./mark-held.ts";
import { useHandKeys } from "./use-hand-keys.ts";
import { useHold } from "./use-hold.ts";
import type { HoldOptions } from "./use-hold.ts";

export type Grasp = { id: string; grip: "body" | "handle" };
export type Hand = {
  piece: ArrangedPiece | null;
  marks: HeldMarks;
  reachFor: (part: DOMStringMap) => Grasp | null;
  drag: (grasp: Grasp, from: Spot) => PieceDrag | null;
  turn: (by: number) => void;
  remove: () => void;
  letGo: () => void;
};
type HandOptions = Omit<HoldOptions, "marks" | "piece"> & { board: RefObject<HTMLElement | null> };

export function useHand({ board, ...options }: HandOptions): Hand {
  const { floor, index, arranging } = options;
  const [chosen, setChosen] = useState<{ index: number; id: string } | null>(null);
  const outline = useRef<SVGGElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const marks = useMemo(() => ({ board, outline, tools }), [board]);
  const piece = arranging && chosen?.index === index ? pieceOn(floor, chosen.id) : null;
  const control = useHold({ ...options, marks, piece });
  const { hold, take, drop, dropSoon, putBack } = control;

  function reachFor({ grab, piece: id }: DOMStringMap): Grasp | null {
    const isHandle = grab === "turn-piece";
    const target = isHandle ? piece : pieceOn(floor, id);
    if (!arranging || !target) {
      return null;
    }
    if (target !== piece) {
      putBack();
      setChosen({ index, id: target.id });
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
    setChosen(null);
  }

  function remove(): void {
    letGo();
    if (piece) {
      arranging?.onArrange({ kind: "remove", id: piece.id });
    }
  }

  useHandKeys(piece !== null, { hold, turn, remove, escape: () => (hold.current ? putBack() : letGo()) });

  return { piece, marks, reachFor, drag, turn, remove, letGo };
}
