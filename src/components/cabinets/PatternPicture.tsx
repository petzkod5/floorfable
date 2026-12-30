import type { ReactNode } from "react";

import type { BacksplashPattern } from "../../lib/plan/furniture/backsplashes.ts";

const LINES: Record<BacksplashPattern, string> = {
  subway: "M0 8H36M0 16H36M12 0V8M28 0V8M4 8V16M20 8V16M12 16V24M28 16V24",
  stacked: "M0 8H36M0 16H36M10 0V24M26 0V24",
  square: "M0 12H36M6 0V24M18 0V24M30 0V24",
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
