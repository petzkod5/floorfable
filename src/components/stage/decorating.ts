import type { Spot } from "../../lib/plan/geometry.ts";
import type { Coat, PaintColor } from "../../lib/plan/paint/coats.ts";

export type Painter = { color: PaintColor; onPaint: (at: Spot) => void };
export type Decorating = { coats: Coat[]; painter: Painter | null };

export const UNDECORATED: Decorating = { coats: [], painter: null };
