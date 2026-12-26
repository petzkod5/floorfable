import type { Decorating, Editor, Paint } from "../../stage/edit/editing.ts";

export type Coloring = { decorating: Decorating; say: (text: string) => void };
export type PaintInUse = Pick<Decorating, "coats" | "onChoice"> &
  Pick<Coloring, "say"> &
  Pick<Editor, "onPaint"> & { paint: Paint };
