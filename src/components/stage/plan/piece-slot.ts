import { createContext } from "react";
import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import type { Arranging } from "./arranging.ts";
import type { PlanScale } from "./plan-scale.ts";

export type OnPlan = { level: Level; floor: FloorToArrange; scale: PlanScale };
export type PieceOnPlan = { piece: ArrangedPiece; on: OnPlan; arranging: Arranging };
type PieceSlot = { box: HTMLElement | null; renderFacts: (chosen: PieceOnPlan) => ReactNode };

export const PieceSlotContext = createContext<PieceSlot | null>(null);
