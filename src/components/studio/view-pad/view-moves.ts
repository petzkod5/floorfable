import type { ReactNode } from "react";

import { AddIcon, TurnLeftIcon, TurnRightIcon } from "../../Icons.tsx";
import type { ViewMode } from "../../stage/view-mode.ts";
import { NO_TURN } from "../../stage/view-turns.ts";
import type { Turn, ViewTurns } from "../../stage/view-turns.ts";
import type { Command } from "../dock/tool.ts";
import { MinusIcon, TiltDownIcon, TiltUpIcon } from "./PadIcons.tsx";

export type MoveName = "left" | "right" | "up" | "down" | "closer" | "farther";
export type ViewMove = Command & { name: MoveName; label: string; shortcut: string; Icon: () => ReactNode };
type MoveKind = Omit<ViewMove, "use" | "label" | "otherShortcut"> & {
  by: Partial<Turn>;
  arrow?: string;
  fromAbove: string;
  onWalk: string | null;
};

const MOVES: MoveKind[] = [
  {
    name: "closer",
    fromAbove: "Closer",
    onWalk: null,
    shortcut: "Plus",
    Icon: AddIcon,
    by: { closer: 1 },
  },
  {
    name: "up",
    fromAbove: "Look from higher up",
    onWalk: "Look up",
    shortcut: "KeyI",
    arrow: "ArrowUp",
    Icon: TiltUpIcon,
    by: { up: 1 },
  },
  {
    name: "left",
    fromAbove: "Go around to the left",
    onWalk: "Look left",
    shortcut: "KeyJ",
    arrow: "ArrowLeft",
    Icon: TurnLeftIcon,
    by: { left: 1 },
  },
  {
    name: "right",
    fromAbove: "Go around to the right",
    onWalk: "Look right",
    shortcut: "KeyL",
    arrow: "ArrowRight",
    Icon: TurnRightIcon,
    by: { left: -1 },
  },
  {
    name: "farther",
    fromAbove: "Farther away",
    onWalk: null,
    shortcut: "-",
    Icon: MinusIcon,
    by: { closer: -1 },
  },
  {
    name: "down",
    fromAbove: "Look from lower down",
    onWalk: "Look down",
    shortcut: "KeyK",
    arrow: "ArrowDown",
    Icon: TiltDownIcon,
    by: { up: -1 },
  },
];

export function viewMoves(mode: ViewMode, turns: ViewTurns): ViewMove[] {
  if (mode === "plan") {
    return [];
  }
  return MOVES.flatMap(({ fromAbove, onWalk, arrow, by, ...move }) => {
    const label = mode === "walk" ? onWalk : fromAbove;
    const use = (): void => turns.turn({ ...NO_TURN, ...by });
    const arrowKey = arrow !== undefined && mode === "model" ? { otherShortcut: arrow } : {};
    return label === null ? [] : [{ ...move, ...arrowKey, label, use, mayRepeat: true }];
  });
}
