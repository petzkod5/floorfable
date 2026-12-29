import type { RoofPlan } from "../house/roof-plan.ts";
import type { BuiltInPicture } from "../picture.ts";
import type { RawPlan } from "../plan/schema.ts";
import { planFromTracing } from "../plan/tracing.ts";
import { COLUMBIA_BASEMENT } from "./basement.ts";
import { COLUMBIA_MAIN_FLOOR } from "./main-floor.ts";
import { COLUMBIA_UPSTAIRS } from "./upstairs.ts";

type ColumbiaFloor = {
  name: string;
  storey: number;
  picture: BuiltInPicture;
  width: number;
  height: number;
  raw: RawPlan;
};

export const COLUMBIA_ROOF: RoofPlan = { shape: "gable", pitch: 9, ridge: "across" };

export const COLUMBIA_FLOORS: ColumbiaFloor[] = [
  {
    name: "Basement",
    storey: -1,
    picture: { builtIn: "columbia-basement" },
    width: 1860,
    height: 1818,
    raw: planFromTracing(COLUMBIA_BASEMENT),
  },
  {
    name: "Main floor",
    storey: 0,
    picture: { builtIn: "columbia-main-floor" },
    width: 1366,
    height: 1860,
    raw: planFromTracing(COLUMBIA_MAIN_FLOOR),
  },
  {
    name: "Upstairs",
    storey: 1,
    picture: { builtIn: "columbia-upstairs" },
    width: 1860,
    height: 1818,
    raw: planFromTracing(COLUMBIA_UPSTAIRS),
  },
];
