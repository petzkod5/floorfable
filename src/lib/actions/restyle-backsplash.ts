import type { z } from "zod";

import { pieceOn } from "../plan/furniture/arrange.ts";
import { backsplashRun } from "../plan/furniture/backsplash-run.ts";
import type { BacksplashRun } from "../plan/furniture/backsplash-run.ts";
import { firstBacksplashOn } from "../plan/furniture/backsplashes.ts";
import type { LookEdit } from "../plan/furniture/change-look.ts";
import type { LevelToChange } from "./find.ts";
import type { backsplashChangeInput } from "./look-inputs.ts";

export type BacksplashChange = z.output<typeof backsplashChangeInput> | null;

export function backsplashEdits(ids: string[], change: BacksplashChange, on: LevelToChange): LookEdit[] {
  return runsAlong(ids, on).flatMap(({ ids: along, backsplash, isOverVanity }): LookEdit[] => {
    if (change !== null && change.pattern === undefined && !backsplash) {
      return [];
    }
    const next = change && { ...(backsplash ?? firstBacksplashOn(isOverVanity)), ...change };
    return [{ kind: "restyle", ids: along, look: { backsplash: next } }];
  });
}

function runsAlong(ids: string[], { floor, level }: LevelToChange): BacksplashRun[] {
  const covered = new Set<string>();
  const runs: BacksplashRun[] = [];
  for (const id of ids) {
    const piece = covered.has(id) ? null : pieceOn(floor, id);
    const run = piece && backsplashRun(piece, floor, level.placed.walls);
    if (run) {
      runs.push(run);
      for (const one of run.ids) {
        covered.add(one);
      }
    }
  }
  return runs;
}
