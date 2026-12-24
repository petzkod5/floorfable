import { distance } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { formatDistance } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { SeenPose } from "../../stage/pose-store.ts";
import { asideOfBearing, asideOfSpot, isInFront, placeNames, placeOnStrip } from "./bearings.ts";
import type { NamePlace } from "./bearings.ts";

export type Mark = { bearing: number; element: HTMLElement };
export type RoomName = { room: number; middle: Spot; element: HTMLElement };

export function aimMarks(marks: Mark[], pose: SeenPose, { facing, width }: { facing: number; width: number }): void {
  for (const { bearing, element } of marks) {
    const aside = asideOfBearing(pose, bearing, facing);
    putAt(element, isInFront(aside) ? { x: placeOnStrip(aside, width), row: 0, opacity: 1 } : null);
  }
}

export function aimNames(names: RoomName[], pose: SeenPose, { units, width }: { units: Units; width: number }): void {
  const others = names
    .filter(({ room }) => room !== pose.room)
    .map(({ middle, element }) => ({
      element,
      aside: asideOfSpot(pose, middle),
      meters: distance(pose, middle),
    }));
  for (const { element, meters } of others) {
    writeDistance(element, formatDistance(meters, units));
  }
  const places = placeNames(
    others.map((name) => ({ ...name, width: name.element.offsetWidth })),
    width,
  );
  for (const { element } of names) {
    putAt(element, places.get(element) ?? null);
  }
}

function writeDistance(element: HTMLElement, words: string): void {
  const line = element.querySelector("small");
  if (line && line.textContent !== words) {
    line.textContent = words;
  }
}

function putAt({ style, dataset }: HTMLElement, place: NamePlace | null): void {
  style.visibility = place ? "visible" : "hidden";
  if (place) {
    style.translate = `calc(${place.x}px - 50%)`;
    style.opacity = String(place.opacity);
    dataset["row"] = String(place.row);
  }
}
