import { useMemo } from "react";

import { useSingleKeys } from "../../single-keys.ts";
import type { ViewMode } from "../../stage/view-mode.ts";
import { createViewTurns } from "../../stage/view-turns.ts";
import type { ViewTurns } from "../../stage/view-turns.ts";
import { withoutSingleKeys } from "../dock/shortcuts.ts";
import { viewMoves } from "./view-moves.ts";
import type { ViewMove } from "./view-moves.ts";

export function useViewMoves(mode: ViewMode, has3d: boolean): { turns: ViewTurns; moves: ViewMove[] } {
  const turns = useMemo(() => createViewTurns(), []);
  const areKeysOn = useSingleKeys() || mode === "walk";
  const moves = has3d ? viewMoves(mode, turns) : [];
  return { turns, moves: areKeysOn ? moves : moves.map((move) => withoutSingleKeys(move)) };
}
