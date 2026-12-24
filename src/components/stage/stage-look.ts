import { createContext } from "react";

import { CUT_EDGE, MAT, MAT_CLOTH, MAT_LINE } from "./stage-colors.ts";

export type StageLook = {
  backdrop: string;
  cutEdge: string;
  ground: "mat" | "sweep";
  cloth: string;
  line: string | null;
  followsSky: boolean;
  shadow: number;
  clay: string | null;
  isRoofed: boolean;
};

export const CUTTING_MAT: StageLook = {
  backdrop: MAT,
  cutEdge: CUT_EDGE,
  ground: "mat",
  cloth: MAT_CLOTH,
  line: MAT_LINE,
  followsSky: true,
  shadow: 0,
  clay: null,
  isRoofed: true,
};

export const StageLookContext = createContext<StageLook>(CUTTING_MAT);
