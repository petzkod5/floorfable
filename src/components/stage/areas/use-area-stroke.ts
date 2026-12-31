import { useMemo } from "react";

import type { Draft, Sketching } from "../draw/drawing.ts";
import { useDrawStroke } from "../draw/use-draw-stroke.ts";
import { withAreas } from "./areas.ts";
import type { AreaDraft, Areas } from "./areas.ts";
import { useAreaPull } from "./use-area-pull.ts";
import type { AreaStroke, AreaStrokeOptions } from "./use-area-pull.ts";

const nothing = (): void => undefined;
const NO_WALLS = { all: [], chosen: null, onChoose: nothing, onRemove: nothing, onLeave: nothing };
const NO_OPENINGS = { ...NO_WALLS, front: null };

export function useAreaStroke(options: AreaStrokeOptions): AreaStroke {
  const { board, scale, areas, units } = options;
  const { sketch, all, tool } = areas;
  const snapping = useMemo(() => withAreas({ sketch, all }, null), [sketch, all]);
  const drawing = drawingOf(areas, snapping);
  const drawn = useDrawStroke({ board, scale, drawing, units });
  const pulled = useAreaPull(options);
  const draft = useMemo(() => drawn.draft && newAreaFrom(drawn.draft), [drawn.draft]);
  return tool === "draw" ? { ...drawn, draft } : pulled;
}

function drawingOf({ tool, onDraw, onSay, build }: Areas, sketch: Sketching["sketch"]): Sketching {
  return {
    sketch,
    tool: tool === "draw" ? "area" : "choose",
    walls: NO_WALLS,
    openings: NO_OPENINGS,
    onChoose: nothing,
    onDraw: (draft) => {
      const area = newAreaFrom(draft);
      if (area) {
        onDraw(area);
      }
    },
    onSay,
    build: (draft) => {
      const area = newAreaFrom(draft);
      return { refusal: area && build(area).refusal };
    },
  };
}

function newAreaFrom(draft: Draft): AreaDraft | null {
  return draft.kind === "room" ? { ...draft, kind: "new" } : null;
}
