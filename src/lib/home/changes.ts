import { MAX_TITLE } from "../fable.ts";
import type { FableChanges, FableSettings, FloorChanges } from "../fable.ts";
import { isSamePicture } from "../picture.ts";
import { visibleCoats } from "../plan/paint/coats.ts";
import type { Home, HomeFloor, OpenHome, View } from "./home.ts";

type SunPart = "place" | "date" | "facing" | "minutes";

const UNNAMED = "Home without a name";
const SUN_PARTS: readonly SunPart[] = ["place", "date", "facing", "minutes"];
const COPY = /^(?<name>.*?) copy(?: (?<number>\d+))?$/su;

export function titleOf({ title }: Pick<Home, "title">): string {
  return title.trim().slice(0, MAX_TITLE).trim() || UNNAMED;
}

export function settingsOf({ home, view }: OpenHome): FableSettings {
  return { ...view, paint: visibleCoats(home.paint), flooring: home.flooring };
}

export function changesBetween(before: OpenHome, after: OpenHome): FableChanges | null {
  if (haveOtherDrawings(before.home, after.home)) {
    return null;
  }
  const title = titleOf(after.home);
  const { roof, paint, flooring } = after.home;
  const floors = changedFloors(before.home, after.home);
  const isDecorated = paint !== before.home.paint || flooring !== before.home.flooring;
  return {
    ...(title !== titleOf(before.home) && { title }),
    ...(roof !== before.home.roof && { roof }),
    ...(floors.length > 0 && { floors }),
    ...((isDecorated || !isSameView(before.view, after.view)) && { settings: settingsOf(after) }),
  };
}

export function titleOfCopy(title: string, taken: string[]): string {
  const { name = title, number = "1" } = COPY.exec(title)?.groups ?? {};
  const first = title === name ? 1 : Number(number) + 1;
  return freeCopyTitle(name, first, new Set(taken));
}

export function isSameView(before: View, after: View, parts = SUN_PARTS): boolean {
  const isSameSun = parts.every((part) => before.sun.settings?.[part] === after.sun.settings?.[part]);
  return before.units === after.units && before.sun.on === after.sun.on && isSameSun;
}

export function haveOtherDrawings({ floors: before }: Home, { floors: after }: Home): boolean {
  return before.length !== after.length || after.some((floor, index) => !isSameDrawing(floor, before[index]));
}

export function changedFloors({ floors: before }: Home, { floors: after }: Home): FloorChanges[] {
  return after.flatMap(({ storey, raw, arrangement }, index) => {
    const isRead = raw !== before[index]?.raw;
    const isArranged = arrangement !== before[index]?.arrangement;
    return isRead || isArranged ? [{ storey, ...(isRead && { plan: raw }), ...(isArranged && { arrangement }) }] : [];
  });
}

function freeCopyTitle(name: string, number: number, taken: Set<string>): string {
  const ending = number === 1 ? " copy" : ` copy ${number}`;
  const title = `${name.slice(0, MAX_TITLE - ending.length)}${ending}`;
  return taken.has(title) ? freeCopyTitle(name, number + 1, taken) : title;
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
