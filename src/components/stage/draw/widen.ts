import type { Bounds } from "../../../lib/plan/geometry.ts";

export function widen({ left, right, top, bottom }: Bounds, around: number): Bounds {
  return {
    left: left - around,
    right: right + around,
    top: top - around,
    bottom: bottom + around,
  };
}
