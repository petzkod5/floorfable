import { MAX_TITLE } from "../../../lib/fable.ts";
import type { FableChanges, FableSettings, FloorChanges } from "../../../lib/fable.ts";
import type { OpenHome } from "../../../lib/home/home.ts";
import { isSamePicture } from "../../../lib/picture.ts";
import { visibleCoats } from "../../../lib/plan/paint/coats.ts";
import type { Home, HomeFloor } from "../home.ts";
import type { Scope } from "./desk.ts";

export type View = OpenHome["view"];
export type Work = { home: Home; view: View };

const UNNAMED = "Home without a name";
const SETTLED_SUN_PARTS = ["place", "date", "facing"] as const;
const ALL_SUN_PARTS = [...SETTLED_SUN_PARTS, "minutes"] as const;
const COPY = /^(?<name>.*?) copy(?: (?<number>\d+))?$/su;

export function titleOf({ title }: Pick<Home, "title">): string {
  return title.trim().slice(0, MAX_TITLE).trim() || UNNAMED;
}

export function settingsOf({ home, view }: Work): FableSettings {
  return { ...view, paint: visibleCoats(home.paint) };
}

export function differs(before: Work, after: Work, scope: Scope): boolean {
  return (
    titleOf(before.home) !== titleOf(after.home) ||
    before.home.roof !== after.home.roof ||
    before.home.paint !== after.home.paint ||
    haveOtherDrawings(before.home, after.home) ||
    changedFloors(before.home, after.home).length > 0 ||
    (scope !== "home" && !isSameView(before.view, after.view, scope))
  );
}

export function changesBetween(before: Work, after: Work): FableChanges | null {
  if (haveOtherDrawings(before.home, after.home)) {
    return null;
  }
  const title = titleOf(after.home);
  const { roof, paint } = after.home;
  const floors = changedFloors(before.home, after.home);
  const isPainted = paint !== before.home.paint;
  return {
    ...(title !== titleOf(before.home) && { title }),
    ...(roof !== before.home.roof && { roof }),
    ...(floors.length > 0 && { floors }),
    ...((isPainted || !isSameView(before.view, after.view, "all")) && { settings: settingsOf(after) }),
  };
}

export function asCopy(taken: string[]): (work: Work) => Work {
  return (work) => {
    const title = titleOf(work.home);
    const { name = title, number = "1" } = COPY.exec(title)?.groups ?? {};
    const first = title === name ? 1 : Number(number) + 1;
    return { ...work, home: { ...work.home, title: freeCopyTitle(name, first, new Set(taken)) } };
  };
}

export function asCopyAgain(taken: string[]): (work: Work, kept: Work | null) => Work {
  return (work, kept) => {
    const isNamed = kept !== null && titleOf(kept.home) !== titleOf(work.home);
    return isNamed ? work : asCopy(taken)(work);
  };
}

function freeCopyTitle(name: string, number: number, taken: Set<string>): string {
  const ending = number === 1 ? " copy" : ` copy ${number}`;
  const title = `${name.slice(0, MAX_TITLE - ending.length)}${ending}`;
  return taken.has(title) ? freeCopyTitle(name, number + 1, taken) : title;
}

function isSameView(before: View, after: View, scope: Scope): boolean {
  const parts = scope === "settled" ? SETTLED_SUN_PARTS : ALL_SUN_PARTS;
  const isSameSun = parts.every((part) => before.sun.settings?.[part] === after.sun.settings?.[part]);
  return before.units === after.units && before.sun.on === after.sun.on && isSameSun;
}

function haveOtherDrawings({ floors: before }: Home, { floors: after }: Home): boolean {
  return before.length !== after.length || after.some((floor, index) => !isSameDrawing(floor, before[index]));
}

function isSameDrawing(floor: HomeFloor, other: HomeFloor | undefined): boolean {
  return (
    other !== undefined &&
    floor.storey === other.storey &&
    floor.name === other.name &&
    floor.width === other.width &&
    floor.height === other.height &&
    isSamePicture(floor.picture, other.picture)
  );
}

function changedFloors({ floors: before }: Home, { floors: after }: Home): FloorChanges[] {
  return after.flatMap(({ storey, raw, arrangement }, index) => {
    const isRead = raw !== before[index]?.raw;
    const isArranged = arrangement !== before[index]?.arrangement;
    return isRead || isArranged ? [{ storey, ...(isRead && { plan: raw }), ...(isArranged && { arrangement }) }] : [];
  });
}
