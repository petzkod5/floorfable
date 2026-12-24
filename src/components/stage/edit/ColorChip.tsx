import type { ReactNode } from "react";

import type { PaintColor } from "../../../lib/plan/paint/coats.ts";

export function ColorChip({ color }: { color: PaintColor }): ReactNode {
  return (
    <span className={color === null ? "color-chip bare" : "color-chip"} style={{ backgroundColor: color ?? "" }} />
  );
}
