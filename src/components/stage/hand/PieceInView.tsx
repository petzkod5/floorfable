import { useSyncExternalStore } from "react";
import type { ReactNode, RefObject } from "react";

import { asSentence, nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { useSingleKeys } from "../../single-keys.ts";
import type { Arranging } from "../plan/arranging.ts";
import type { Carrying } from "./carrying.ts";
import { changePiece } from "./change-piece.ts";
import type { PieceChange } from "./change-piece.ts";
import { useClicks } from "./use-clicks.ts";
import { useDeleteKey } from "./use-delete-key.ts";

type PieceInViewProps = {
  carrying: Carrying;
  arranging: Arranging;
  view: RefObject<HTMLElement | null>;
  isActing: boolean;
};

const BUTTONS: { change: PieceChange; label: string }[] = [
  { change: "move", label: "Move" },
  { change: "duplicate", label: "Duplicate" },
  { change: "swap", label: "Swap" },
  { change: "remove", label: "Remove" },
];

export function PieceInView({ carrying, arranging, view, isActing }: PieceInViewProps): ReactNode {
  const { sight, isHandFree } = carrying;
  const seen = useSyncExternalStore(sight.subscribe, sight.get);
  const hasSingleKeys = useSingleKeys();
  const isActive = isHandFree && !isActing;

  function changeSeen(change: PieceChange): void {
    const now = sight.get();
    if (now) {
      changePiece(change, now.piece, arranging);
    }
  }

  useClicks(view, isActive, ({ button, hasShift }) => {
    if (button === "main") {
      changeSeen("move");
    } else if (button === "middle") {
      changeSeen(hasShift ? "duplicate" : "remove");
    }
  });
  useDeleteKey(isActive, () => changeSeen("remove"));

  return (
    <div
      className="furniture-in-view"
      role="group"
      aria-label="Furniture you're looking at"
      hidden={!isActive || (hasSingleKeys && !seen)}
    >
      <p>{seen ? asSentence(nameOf(seen.piece, arranging.units)) : "Look at a piece of furniture"}</p>
      {!hasSingleKeys &&
        BUTTONS.map(({ change, label }) => (
          <button key={change} type="button" aria-disabled={!seen} onClick={() => changeSeen(change)}>
            {label}
          </button>
        ))}
    </div>
  );
}
