import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";

import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { SHOWER_GLASS } from "./shower-glass-material.ts";
import { glassInHand } from "./shower-glass.ts";

export function GlassInHand({ piece, renderOrder = 0 }: { piece: ShownPiece | null; renderOrder?: number }): ReactNode {
  const shape = useMemo(() => glassInHand(piece), [piece]);
  useEffect(() => () => shape.dispose(), [shape]);
  return <mesh geometry={shape} material={SHOWER_GLASS} renderOrder={renderOrder} receiveShadow />;
}
