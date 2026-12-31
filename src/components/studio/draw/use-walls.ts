import { useMemo, useState } from "react";

import { changeHome } from "../../../lib/actions/perform.ts";
import { describeLost } from "../../../lib/draw/describe-lost.ts";
import { sketchOfLevel } from "../../../lib/draw/redraw-floors.ts";
import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
import { describeWall, nameWall } from "../../../lib/draw/wall-names.ts";
import { nearestStretch, stretchAt, stretchesOf } from "../../../lib/draw/wall-stretches.ts";
import type { Stretch } from "../../../lib/draw/wall-stretches.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { Built } from "../../stage/draw/drawing.ts";
import type { HomeEdit } from "../home-history.ts";
import type { Homes } from "../use-homes.ts";

type WallsOptions = { homes: Homes; floor: number | null; sketch: Sketch | null; units: Units };
type ChosenWall = { storey: number; at: Spot };
type Say = (text: string) => void;
export type WallsControl = {
  all: Stretch[];
  chosen: Stretch | null;
  choose: (at: Spot | null) => void;
  change: (edit: HomeEdit, after: Spot) => boolean;
  remove: (wall: Stretch) => boolean;
};

const NOTHING: Stretch[] = [];
export const PREVIEW = "Keep or discard the design before you change the rooms";
const DONE = "Changed the wall";
const AT_WALL = 0.05;

export function useWalls({ homes, floor, sketch, units }: WallsOptions, say: Say): WallsControl {
  const [chosen, setChosen] = useState<ChosenWall | null>(null);
  const all = useMemo(() => (sketch ? stretchesOf(sketch) : NOTHING), [sketch]);
  const choose = (at: Spot | null): void => setChosen(at && floor !== null ? { storey: floor, at } : null);

  function change(edit: HomeEdit, after: Spot, describe: (now: Sketch) => string): boolean {
    const refusal = homes.isPreview === true ? null : homes.edit(edit);
    if (homes.isPreview === true || refusal) {
      say(refusal ? shortReason(refusal.message) : PREVIEW);
      return false;
    }
    const level = homes.latest().house.levels.find(({ storey }) => storey === floor);
    say(level ? describeChange(sketch, sketchOfLevel(level), describe) : DONE);
    choose(after);
    return true;
  }

  function chooseNearest(at: Spot): void {
    const level = homes.latest().house.levels.find(({ storey }) => storey === floor);
    const near = level && nearestStretch(stretchesOf(sketchOfLevel(level)), at, Infinity);
    choose(near ? middleOf(near.line) : null);
  }

  return {
    all,
    chosen: chosen !== null && chosen.storey === floor ? nearestStretch(all, chosen.at, AT_WALL) : null,
    choose,
    change: (edit, after) => change(edit, after, (now) => describeAt(now, after, units)),
    remove: (wall) => {
      const at = middleOf(wall.line);
      const words = sketch ? `Removed ${nameWall(wall, sketch)}` : DONE;
      const isDone = floor !== null && change({ name: "remove-wall", input: { floor, at } }, at, () => words);
      if (isDone) {
        chooseNearest(at);
      }
      return isDone;
    },
  };
}

function describeChange(before: Sketch | null, now: Sketch, describe: (now: Sketch) => string): string {
  const lost = (before?.openings.length ?? 0) - now.openings.length;
  return `${describe(now)}${describeLost(lost)}`;
}

function describeAt(sketch: Sketch, at: Spot, units: Units): string {
  const wall = stretchAt(sketch, at);
  return wall ? describeWall(wall, sketch, units) : DONE;
}

export function buildWith({ home }: Pick<Homes, "home">, edit: HomeEdit, floor: number): Built {
  const outcome = changeHome(home, edit);
  if (outcome.refusal) {
    return { level: null, flooring: null, refusal: outcome.refusal.message };
  }
  const level = outcome.home.house.levels.find(({ storey }) => storey === floor);
  return level
    ? { level, flooring: outcome.home.flooring, refusal: null }
    : { level: null, flooring: null, refusal: "That floor is gone." };
}
