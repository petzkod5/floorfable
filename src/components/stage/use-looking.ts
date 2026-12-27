import { useMouseBack } from "./edit/use-mouse-back.ts";
import { useDragToLook } from "./use-drag-to-look.ts";
import { useLookTurns } from "./use-look-turns.ts";
import type { LookTurns } from "./use-look-turns.ts";
import { useMouseLook } from "./use-mouse-look.ts";

type LookingOptions = LookTurns & { inHand: object | null; swapped: object | null; mayHoldMouse: boolean };

export function useLooking(canvas: HTMLCanvasElement, options: LookingOptions): void {
  const { look, entry, inHand, swapped, mayHoldMouse } = options;
  useDragToLook(canvas, look, entry);
  useMouseLook(canvas, look, mayHoldMouse);
  useMouseBack(canvas, inHand);
  useMouseBack(canvas, swapped);
  useLookTurns(options);
}
