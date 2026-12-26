import { useRef } from "react";

import { copyOf } from "../../../lib/plan/furniture/new-piece.ts";
import { rememberDeed } from "../../used-hints.ts";
import { useCarry } from "./use-carry.ts";
import type { Carry, CarryOptions } from "./use-carry.ts";
import { useHandKeys } from "./use-hand-keys.ts";
import { usePointerOver } from "./use-pointer-over.ts";

export type NewPiece = Pick<Carry, "shown" | "outline">;

const MAIN_BUTTON = 1;

export function useNewPiece(options: CarryOptions): NewPiece {
  const { board, arranging } = options;
  const { piece, shown, outline, show, turn, putDown } = useCarry(options);
  const isPressed = useRef(false);
  const putAway = (): void => arranging?.onPutAway();

  function release(isMoreWanted: boolean): void {
    const placed = isPressed.current ? putDown() : null;
    isPressed.current = false;
    if (placed) {
      rememberDeed("place-piece");
    }
    if (placed && isMoreWanted) {
      arranging?.onPickUp(copyOf(placed));
    } else if (placed) {
      putAway();
    }
  }

  usePointerOver(board, {
    onMove: (over) => {
      isPressed.current ||= over?.buttons === MAIN_BUTTON;
      show({ over, isSnapping: over?.altKey ?? false });
    },
    onPress: (isDown) => {
      isPressed.current = isDown;
    },
    onRelease: release,
  });
  useHandKeys(piece !== null, {
    snap: (isSnapping) => {
      show({ isSnapping });
      return true;
    },
    turn: (by) => {
      turn(by);
      rememberDeed("turn-piece");
    },
    remove: putAway,
    escape: putAway,
  });

  return { shown, outline };
}
