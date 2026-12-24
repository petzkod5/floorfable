"use client";

import { useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

import type { Arrangement } from "../../../lib/arrangement.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { piecesInHome } from "../../../lib/plan/furniture/pieces-in-home.ts";
import type { Plan } from "../../../lib/plan/model.ts";
import { surroundingsOf } from "../../../lib/plan/surroundings.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { SunSettings } from "../../../lib/sun.ts";
import type { Booth } from "../../stage/photo/PhotoBooth.tsx";
import { createSampleHome } from "../../studio/home.ts";
import type { ChangeSun } from "../../sun/use-day-player.ts";
import { lateAfternoon } from "./late-afternoon.ts";
import { usePaints } from "./use-paints.ts";
import type { Paints } from "./use-paints.ts";
import { usePlace } from "./use-place.ts";
import type { Standing } from "./use-place.ts";

type Moment = Pick<SunSettings, "date" | "minutes">;
type Options = { isSunny: boolean; room?: string; heading?: number; isEditing?: boolean; moment?: Moment };
type Settings = {
  title: string;
  plan: Plan;
  units: Units;
  isSunny: boolean;
  sun: SunSettings;
  isFurnished: boolean;
  arrangement: Arrangement | null;
  pieces: ShownPiece[];
  booth: RefObject<Booth | null>;
  setUnits: (units: Units) => void;
  setSunny: (isSunny: boolean) => void;
  changeSun: ChangeSun;
  setFurnished: (isFurnished: boolean) => void;
  setArrangement: (arrangement: Arrangement | null) => void;
};

export type Prototype = Settings & Standing & Paints;

export function usePrototype({ isSunny: startsSunny, room, heading, moment, isEditing = true }: Options): Prototype {
  const { title, plan } = useMemo(() => createSampleHome(), []);
  const [units, setUnits] = useState<Units>("ft");
  const [isSunny, setIsSunny] = useState(startsSunny);
  const [sun, setSun] = useState(() => ({ ...lateAfternoon(), ...moment }));
  const [isFurnished, setIsFurnished] = useState(true);
  const [arrangement, setArrangement] = useState<Arrangement | null>(null);
  const booth = useRef<Booth>(null);
  const pieces = useMemo(() => piecesInHome(plan, arrangement), [plan, arrangement]);
  const barriers = useMemo(() => surroundingsOf(plan, pieces).barriers, [plan, pieces]);
  const place = usePlace({ plan, barriers, room: room ?? null, ...(heading !== undefined && { heading }) });
  const paints = usePaints(plan, isEditing);

  return {
    ...place,
    ...paints,
    title,
    plan,
    units,
    isSunny,
    sun,
    isFurnished,
    arrangement,
    pieces,
    booth,
    setUnits,
    setSunny: setIsSunny,
    changeSun: setSun,
    setFurnished: setIsFurnished,
    setArrangement,
  };
}
