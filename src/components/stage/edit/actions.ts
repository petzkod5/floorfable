import type { ReactNode } from "react";

import { DuplicateIcon, PaintIcon, RemoveIcon, SwapIcon } from "../../Icons.tsx";
import type { PieceChange } from "../hand/change-piece.ts";
import { BacksplashIcon, MoveIcon, PutAwayIcon } from "./WheelIcons.tsx";

export type Wording = { label: string; detail: string; outcome: string; Icon: () => ReactNode };
export type RoomAction = Wording & { does: "paint" | "put-away" | "backsplash" | PieceChange };
export type StudioAction = Wording & { isOff?: boolean; whyOff?: string; use: () => void };
export type Action = RoomAction | StudioAction;

export const PAINT: RoomAction = {
  does: "paint",
  label: "Paint",
  detail: "Walls, ceilings and frames",
  outcome: "choose a color",
  Icon: PaintIcon,
};

export const PUT_AWAY: RoomAction = {
  does: "put-away",
  label: "Put away",
  detail: "The piece in your hand",
  outcome: "empty your hand",
  Icon: PutAwayIcon,
};

export const BACKSPLASH: RoomAction = {
  does: "backsplash",
  label: "Backsplash",
  detail: "Tiles above the countertop",
  outcome: "choose the tiles",
  Icon: BacksplashIcon,
};

export const PIECE_CHANGES: RoomAction[] = [
  {
    does: "duplicate",
    label: "Duplicate",
    detail: "Another one like it",
    outcome: "take a copy in hand",
    Icon: DuplicateIcon,
  },
  {
    does: "move",
    label: "Move",
    detail: "The piece you look at",
    outcome: "take it in hand",
    Icon: MoveIcon,
  },
  {
    does: "swap",
    label: "Swap",
    detail: "For another piece",
    outcome: "choose another piece",
    Icon: SwapIcon,
  },
  {
    does: "remove",
    label: "Remove",
    detail: "The piece you look at",
    outcome: "remove it",
    Icon: RemoveIcon,
  },
];
