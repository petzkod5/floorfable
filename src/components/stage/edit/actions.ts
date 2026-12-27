import type { ReactNode } from "react";

import { FurnitureIcon, PaintIcon, RemoveIcon } from "../../Icons.tsx";

export type Action = {
  does: "paint" | "furnish" | "put-away";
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
    does: "put-away",
    label: "Put away",
    detail: "The piece in your hand",
    outcome: "empty your hand",
    Icon: RemoveIcon,
  },
];
