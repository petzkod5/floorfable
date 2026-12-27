import type { ViewTurns } from "../../stage/view-turns.ts";
import { useViewMoves } from "../view-pad/use-view-moves.ts";
import type { ViewMove } from "../view-pad/view-moves.ts";
import { studioTools } from "./studio-tools.ts";
import { useShortcuts } from "./use-shortcuts.ts";

type ToolParts = Parameters<typeof studioTools>[0];
type StudioTools = ReturnType<typeof studioTools> & { turns: ViewTurns; moves: ViewMove[] };

export function useStudioTools(parts: ToolParts, has3d: boolean): StudioTools {
  const { homes, painting, photo } = parts;
  const { tools, floors } = studioTools(parts);
  const { turns, moves } = useViewMoves(homes.mode, has3d);
  const isBusy = photo.isOpen || painting.decorating.choice?.step === "wheel";
  useShortcuts(isBusy ? [] : [...tools.flat(), floors.up, floors.down, ...moves]);
  return { tools, floors, turns, moves };
}
