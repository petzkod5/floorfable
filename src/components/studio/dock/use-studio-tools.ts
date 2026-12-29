import type { ViewTurns } from "../../stage/view-turns.ts";
import { useViewMoves } from "../view-pad/use-view-moves.ts";
import type { ViewMove } from "../view-pad/view-moves.ts";
import { studioTools } from "./studio-tools.ts";
import type { StudioTools } from "./studio-tools.ts";
import type { ToolParts } from "./tool-parts.ts";
import { useShortcuts } from "./use-shortcuts.ts";

type ToolsInUse = Omit<StudioTools, "all"> & { turns: ViewTurns; moves: ViewMove[] };

export function useStudioTools(parts: ToolParts, has3d: boolean): ToolsInUse {
  const { homes, painting, photo } = parts;
  const { toolbox, all, floors } = studioTools(parts);
  const { turns, moves } = useViewMoves(homes.mode, has3d);
  const isBusy = photo.isOpen || painting.decorating.choice?.step === "wheel";
  useShortcuts(isBusy ? [] : [...all, floors.up, floors.down, ...moves]);
  return { toolbox, floors, turns, moves };
}
