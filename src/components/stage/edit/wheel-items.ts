import { createContext } from "react";

import type { Action, Wording } from "./actions.ts";

export type WheelGroup = Omit<Wording, "outcome"> & { parts: Action[]; isOff?: boolean; whyOff?: string };
export type WheelItem = Action | WheelGroup;
export type WheelScene = { pieceInSight: string | null; canHaveBacksplash: boolean; isHandFull: boolean };
export type WheelPlan = (scene: WheelScene) => WheelItem[];

export const WheelPlanContext = createContext<WheelPlan | null>(null);

export function isGroup(item: WheelItem): item is WheelGroup {
  return "parts" in item;
}

export function countParts(item: WheelItem): number {
  return isGroup(item) && item.isOff !== true ? item.parts.length : 0;
}
