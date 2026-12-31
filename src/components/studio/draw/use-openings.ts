import { useMemo, useState } from "react";

import { findPlaced } from "../../../lib/draw/opening-draft.ts";
import { describeOpening, nameOpening } from "../../../lib/draw/opening-names.ts";
import type { WantedOpening } from "../../../lib/draw/place-in-wall.ts";
import { sketchOfLevel } from "../../../lib/draw/redraw-floors.ts";
import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { DrawnOpening, Sketch } from "../../../lib/draw/sketch.ts";
import { frontDoorOf } from "../../../lib/house/front-door.ts";
import type { Level } from "../../../lib/house/level.ts";
import { distance, middleOf } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { HomeEdit } from "../home-history.ts";
import type { Homes } from "../use-homes.ts";
import { PREVIEW } from "./use-walls.ts";

type OpeningsOptions = { homes: Homes; floor: number | null; sketch: Sketch | null; units: Units };
type ChosenOpening = { storey: number; at: Spot };
type Wanted = Pick<WantedOpening, "kind" | "at" | "width">;
export type OpeningsControl = {
  all: DrawnOpening[];
  chosen: DrawnOpening | null;
  front: DrawnOpening | null;
  choose: (at: Spot | null) => void;
  find: (wanted: Wanted) => DrawnOpening | null;
  change: (edit: HomeEdit, wanted: Wanted) => boolean;
  remove: (opening: DrawnOpening) => boolean;
};

const NOTHING: DrawnOpening[] = [];
const AT_OPENING = 0.05;

export function useOpenings(
  { homes, floor, sketch, units }: OpeningsOptions,
  say: (text: string) => void,
): OpeningsControl {
  const [chosen, setChosen] = useState<ChosenOpening | null>(null);
  const all = sketch?.openings ?? NOTHING;
  const { house } = homes.home;
  const front = useMemo(() => {
    const level = house.levels.find(({ storey }) => storey === floor);
    return level ? frontOf(level, all) : null;
  }, [house, floor, all]);
  const choose = (at: Spot | null): void => setChosen(at && floor !== null ? { storey: floor, at } : null);
  const latest = (): Level | undefined => homes.latest().house.levels.find(({ storey }) => storey === floor);

  function perform(edit: HomeEdit): boolean {
    const refusal = homes.isPreview === true ? null : homes.edit(edit);
    if (homes.isPreview === true || refusal) {
      say(refusal ? shortReason(refusal.message) : PREVIEW);
      return false;
    }
    return true;
  }

  function find(wanted: Wanted): DrawnOpening | null {
    const level = latest();
    return level ? findPlaced(sketchOfLevel(level), wanted) : null;
  }

  return {
    all,
    front,
    chosen: chosen !== null && chosen.storey === floor ? nearestTo(all, chosen.at, AT_OPENING) : null,
    choose,
    find,
    change: (edit, wanted) => {
      const isDone = perform(edit);
      const level = latest();
      const placed = isDone ? find(wanted) : null;
      if (placed && level) {
        const now = sketchOfLevel(level);
        const isFront = frontOf(level, [placed]) !== null;
        say(describeOpening(placed, { sketch: now, units, isFront }));
        choose(middleOf(placed));
      }
      return isDone;
    },
    remove: (opening) => {
      const at = middleOf(opening);
      const isDone = floor !== null && perform({ name: "remove-openings", input: { floor, at: [at] } });
      if (isDone && sketch) {
        const level = latest();
        const left = level && nearestTo(sketchOfLevel(level).openings, at, Infinity);
        say(`Removed the ${nameOpening(opening, sketch)}`);
        choose(left ? middleOf(left) : null);
      }
      return isDone;
    },
  };
}

function frontOf(level: Level, openings: DrawnOpening[]): DrawnOpening | null {
  const front = frontDoorOf(level);
  return front && nearestTo(openings, front.middle, AT_OPENING);
}

function nearestTo(openings: DrawnOpening[], at: Spot, reach: number): DrawnOpening | null {
  const [nearest] = openings
    .filter((opening) => distance(middleOf(opening), at) <= reach)
    .toSorted((first, second) => distance(middleOf(first), at) - distance(middleOf(second), at));
  return nearest ?? null;
}
