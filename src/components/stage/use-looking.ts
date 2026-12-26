import type { Paint } from "./edit/editing.ts";
import { useMouseBack } from "./edit/use-mouse-back.ts";
import { useDragToLook } from "./use-drag-to-look.ts";
import { useLookTurns } from "./use-look-turns.ts";
import type { LookTurns } from "./use-look-turns.ts";
import { useMouseLook } from "./use-mouse-look.ts";

type LookingOptions = LookTurns & { paint: Paint | null; mayHoldMouse: boolean };

export function useLooking(canvas: HTMLCanvasElement, options: LookingOptions): void {
  const { look, entry, paint, mayHoldMouse } = options;
  useDragToLook(canvas, look, entry);
  useMouseLook(canvas, look, mayHoldMouse);
  useMouseBack(canvas, paint);
  useLookTurns(options);
}
