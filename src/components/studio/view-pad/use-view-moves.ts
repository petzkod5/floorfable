import { useMemo } from "react";

import type { ViewMode } from "../../stage/view-mode.ts";
import { createViewTurns } from "../../stage/view-turns.ts";
import type { ViewTurns } from "../../stage/view-turns.ts";
import { viewMoves } from "./view-moves.ts";
import type { ViewMove } from "./view-moves.ts";

export function useViewMoves(mode: ViewMode, has3d: boolean): { turns: ViewTurns; moves: ViewMove[] } {
  const turns = useMemo(() => createViewTurns(), []);
  return { turns, moves: has3d ? viewMoves(mode, turns) : [] };
}
