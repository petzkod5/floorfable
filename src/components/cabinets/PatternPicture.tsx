import type { ReactNode } from "react";

import type { BacksplashPattern } from "../../lib/plan/furniture/backsplashes.ts";

const LINES: Record<BacksplashPattern, string> = {
  subway: "M0 8H36M0 16H36M12 0V8M28 0V8M4 8V16M20 8V16M12 16V24M28 16V24",
  stacked: "M0 8H36M0 16H36M10 0V24M26 0V24",
  square: "M0 12H36M6 0V24M18 0V24M30 0V24",
  herringbone:
    "M-6 18L0 24L12 12M6 18L18 30L24 24M-6 6L0 12L12 0M18 18L24 24L36 12M6 6L18 18L24 12M30 18L42 30L48 24M18 6L24 12L36 0M6 -6L18 6L24 0M30 6L42 18L48 12M30 -6L42 6L48 0",
  hexagon:
    "M6 -3V4L12 8L18 4V-3M18 4L24 8L30 4V-3M12 8V16L6 20V27M12 16L18 20V27M24 8V16L18 20M24 16L30 20V27M6 4L0 8V16L6 20M30 4L36 8V16L30 20",
  slab: "",
};
const NOTHING = "M4 22L32 2";

export function PatternPicture({ pattern }: { pattern: BacksplashPattern | null }): ReactNode {
  return (
    <svg viewBox="0 0 36 24" aria-hidden="true">
      <path d={pattern ? LINES[pattern] : NOTHING} />
    </svg>
  );
}
