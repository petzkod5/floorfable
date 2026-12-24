import type { RefObject } from "react";

import type { Paint } from "./edit/editing.ts";
import { useMouseBack } from "./edit/use-mouse-back.ts";
import type { EntryRef } from "./entry.ts";
import type { Look } from "./look.ts";
import { useDragToLook } from "./use-drag-to-look.ts";
import { useMouseLook } from "./use-mouse-look.ts";

type LookingOptions = { look: RefObject<Look>; entry: EntryRef; paint: Paint | null };

export function useLooking(canvas: HTMLCanvasElement, { look, entry, paint }: LookingOptions): void {
  useDragToLook(canvas, look, entry);
  useMouseLook(canvas, look);
  useMouseBack(canvas, paint);
}
