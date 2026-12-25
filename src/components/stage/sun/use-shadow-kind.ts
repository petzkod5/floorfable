import { useLayoutEffect, useMemo } from "react";

import type { Quality } from "../../../lib/quality.ts";
import { useQuality } from "../../quality/use-quality.ts";
import { SoftShadow } from "./soft-shadow.ts";
import type { SunView } from "./soft-shadow.ts";

type ShadowKind = { quality: Quality; pixels: number; filter: SoftShadow["filter"] | undefined };

const PIXELS: Record<Quality, number> = { high: 4096, low: 2048 };

export function useShadowKind(view: SunView): ShadowKind {
  const quality = useQuality();
  const pixels = PIXELS[quality];
  const soft = useMemo(() => (quality === "high" ? new SoftShadow(pixels) : null), [quality, pixels]);
  useLayoutEffect(() => soft?.fitTo(view));
  return { quality, pixels, filter: soft?.filter };
}
