import { useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

import { cornersOf } from "../../../lib/plan/box.ts";
import type { SeenPiece } from "../../../lib/plan/furniture/piece-ahead.ts";
import { edgesOf } from "../../../lib/plan/geometry.ts";
import type { Edge } from "../../../lib/plan/paint/surface-edges.ts";
import { SurfaceMark } from "../edit/SurfaceMark.tsx";
import type { LiftRef } from "../lift.ts";
import type { Sight } from "./sight.ts";

type PieceOutlineProps = { sight: Sight; base: number; lift: LiftRef };

export function PieceOutline({ sight, base, lift }: PieceOutlineProps): ReactNode {
  const seen = useSyncExternalStore(sight.subscribe, sight.get);
  const edges = useMemo(() => (seen ? edgesOfBox(seen, base) : null), [seen, base]);
  return edges && <SurfaceMark edges={edges} walking lift={lift} />;
}

function edgesOfBox({ box, bottom, top }: SeenPiece, base: number): Edge[] {
  const low = base + bottom;
  const high = base + top;
  return edgesOf(cornersOf(box)).flatMap(({ start, end }) => [
    { start: { ...start, y: low }, end: { ...end, y: low } },
    { start: { ...start, y: high }, end: { ...end, y: high } },
    { start: { ...start, y: low }, end: { ...start, y: high } },
  ]);
}
