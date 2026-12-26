import type { ReactNode } from "react";

import type { PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { PaintIcon } from "../../Icons.tsx";
import type { Choice, Place } from "./editing.ts";

export type Action = {
  label: string;
  detail: string;
  outcome: string;
  Icon: () => ReactNode;
  begin: (target: PaintTarget | null, place: Place | null) => Choice;
};

export const ACTIONS: Action[] = [
  {
    label: "Paint",
    detail: "Walls, ceilings and frames",
    outcome: "choose a color",
    Icon: PaintIcon,
    begin: (target, place) => ({ step: "colors", target, place, trying: null }),
  },
];
