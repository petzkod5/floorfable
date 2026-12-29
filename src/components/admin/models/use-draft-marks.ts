import { useCallback, useState } from "react";

import type { GlassMarks } from "../../../lib/glass-marks.ts";
import type { ModelDraft } from "../../../lib/model-reviews.ts";

export type Stroke = { touched: number[]; isGlass: boolean; triangles: number };
export type LetteredDraft = {
  letter: string;
  draft: ModelDraft;
  quarterTurns: number;
  glass: GlassMarks;
  isSeen: boolean;
  onTurn: () => void;
  onPaint: (stroke: Stroke) => void;
};
type DraftMarks = { drafts: LetteredDraft[]; onSeen: (draftId: string) => void };

const FIRST_LETTER = 65;
const NO_GLASS: GlassMarks = { marked: new Set(), triangles: 0 };

export function useDraftMarks(drafts: ModelDraft[]): DraftMarks {
  const [turns, setTurns] = useState<ReadonlyMap<string, number>>(new Map());
  const [glass, setGlass] = useState<ReadonlyMap<string, GlassMarks>>(new Map());
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const onSeen = useCallback((id: string) => setSeen((before) => new Set(before).add(id)), []);

  const lettered = drafts.map((draft, index) => ({
    letter: String.fromCodePoint(FIRST_LETTER + index),
    draft,
    quarterTurns: turns.get(draft.id) ?? 0,
    glass: glass.get(draft.id) ?? NO_GLASS,
    isSeen: seen.has(draft.id),
    onTurn: () => setTurns((before) => new Map(before).set(draft.id, ((before.get(draft.id) ?? 0) + 1) % 4)),
    onPaint: (stroke: Stroke) =>
      setGlass((before) => new Map(before).set(draft.id, painted(before.get(draft.id) ?? NO_GLASS, stroke))),
  }));
  return { drafts: lettered, onSeen };
}

function painted({ marked }: GlassMarks, { touched, isGlass, triangles }: Stroke): GlassMarks {
  const wanted = new Set(touched);
  const kept = [...marked].filter((triangle) => !wanted.has(triangle));
  return { marked: new Set(isGlass ? [...kept, ...touched] : kept), triangles };
}
