import type { RefObject } from "react";

import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import type { Coat } from "../../lib/plan/paint/coats.ts";
import type { SunSettings } from "../../lib/sun.ts";
import type { Destination } from "./destination.ts";
import type { Editing } from "./edit/editing.ts";
import type { Mark } from "./edit/use-mark.ts";
import type { EntryRef } from "./entry.ts";
import type { PieceMoves } from "./piece-moves.ts";
import type { PoseStore } from "./pose-store.ts";
import type { FurnitureState } from "./use-furniture.ts";
import type { ViewTurns } from "./view-turns.ts";
import type { HeldActions } from "./walk-actions.ts";

export type SceneProps = {
  house: House;
  shown: Level | null;
  size: number;
  walking: boolean;
  restarts: number;
  isInWindow: boolean;
  destination: Destination | null;
  sun: SunSettings | null;
  furniture: FurnitureState;
  pieceMoves: PieceMoves;
  held: HeldActions;
  entry: EntryRef;
  labels: RefObject<HTMLDivElement | null>;
  coats: Coat[];
  editing: Editing | null;
  mark: Mark | null;
  poses: PoseStore | undefined;
  turns: ViewTurns | undefined;
  onReachFloor: (level: Level) => void;
  onLeaveWalk: () => void;
};
