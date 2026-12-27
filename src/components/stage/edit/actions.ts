import type { ReactNode } from "react";

import { DuplicateIcon, FurnitureIcon, PaintIcon, RemoveIcon, SwapIcon } from "../../Icons.tsx";
import type { PieceChange } from "../hand/change-piece.ts";
import { MoveIcon, PutAwayIcon } from "./WheelIcons.tsx";

export type Action = {
  does: "paint" | "furnish" | "put-away" | PieceChange;
  label: string;
  detail: string;
  outcome: string;
  Icon: () => ReactNode;
};
export const PAINT: Action = {
  does: "paint",
  label: "Paint",
  detail: "Walls, ceilings and frames",
  outcome: "choose a color",
  Icon: PaintIcon,
};

export const ACTIONS: Action[] = [
  PAINT,
  {
    does: "furnish",
    label: "Furniture",
    detail: "Add a piece to the room",
    outcome: "choose a piece",
    Icon: FurnitureIcon,
  },
  {
    does: "move",
    label: "Move",
    detail: "The piece you look at",
    outcome: "take it in hand",
    Icon: MoveIcon,
  },
  {
    does: "duplicate",
    label: "Duplicate",
    detail: "Another one like it",
    outcome: "take a copy in hand",
    Icon: DuplicateIcon,
  },
  {
    does: "swap",
    label: "Swap",
    detail: "For a piece from a store",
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
  {
    does: "put-away",
    label: "Put away",
    detail: "The piece in your hand",
    outcome: "empty your hand",
    Icon: PutAwayIcon,
  },
];
