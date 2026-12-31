import { changedFloors, haveOtherDrawings, isSameView, titleOf, titleOfCopy } from "../../../lib/home/changes.ts";
import type { OpenHome } from "../../../lib/home/home.ts";
import type { Home } from "../home.ts";
import type { Scope } from "./desk.ts";

export { changesBetween, settingsOf, titleOf } from "../../../lib/home/changes.ts";

export type View = OpenHome["view"];
export type Work = { home: Home; view: View };

const SETTLED_SUN_PARTS = ["place", "date", "facing"] as const;

export function differs(before: Work, after: Work, scope: Scope): boolean {
  return (
    titleOf(before.home) !== titleOf(after.home) ||
    before.home.roof !== after.home.roof ||
    before.home.paint !== after.home.paint ||
    before.home.flooring !== after.home.flooring ||
    haveOtherDrawings(before.home, after.home) ||
    changedFloors(before.home, after.home).length > 0 ||
    (scope !== "home" && !isSameView(before.view, after.view, scope === "settled" ? SETTLED_SUN_PARTS : undefined))
  );
}

export function asCopy(taken: string[]): (work: Work) => Work {
  return (work) => ({ ...work, home: { ...work.home, title: titleOfCopy(titleOf(work.home), taken) } });
}

export function asCopyAgain(taken: string[]): (work: Work, kept: Work | null) => Work {
  return (work, kept) => {
    const isNamed = kept !== null && titleOf(kept.home) !== titleOf(work.home);
    return isNamed ? work : asCopy(taken)(work);
  };
}
