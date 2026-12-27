import { itemAt } from "../../item-at.ts";
import type { Room } from "../model.ts";
import type { OpeningKind } from "../schema.ts";
import { describeRoom } from "./room-words.ts";
import { outwardFrom } from "./stretches.ts";
import type { Stretch } from "./stretches.ts";

type Named = { name: string; bearing: number };

const WAYS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
const FULL_TURN = 360;

export function describeWall(stretches: Stretch[], behind: Room[], room: Room | undefined): string {
  const others = behind.filter((other) => other !== room);
  if (others.length > 0) {
    return `Wall to ${others.map(({ name }) => describeRoom(name)).join(" and ")}`;
  }
  if (behind.length > 0) {
    return "Inner wall";
  }
  const openings = stretches.flatMap(({ wall, from, to }) =>
    wall.openings.filter((opening) => isBetween((opening.from + opening.to) / 2, from, to)),
  );
  const windows = openings.filter(({ kind }) => kind === "window").length;
  if (windows > 0) {
    return windows === 1 ? "Wall with the window" : `Wall with ${windows} windows`;
  }
  return openings.length > 0 ? "Wall with the door" : "Outside wall";
}

export function describeFrame(name: string, kind: OpeningKind, beyond: Room | null): string {
  if (beyond) {
    return `${name} to ${describeRoom(beyond.name)}`;
  }
  return kind === "window" ? name : `${name} to the outside`;
}

export function bearingOf(stretches: Pick<Stretch, "wall" | "side">[]): number {
  const outward = outwardFrom(itemAt(stretches, 0));
  return withinTurn(Math.round((Math.atan2(-outward.x, outward.z) * 180) / Math.PI));
}

export function tellApart<Surface extends Named>(surfaces: Surface[], facing: number): Surface[] {
  const withWay = nameRepeated(surfaces, ({ name, bearing }) => `${name}, ${wayToward(bearing + facing)}`);
  return nameRepeated(withWay, ({ name }, count) => `${name} ${count}`);
}

function nameRepeated<Surface extends Named>(
  surfaces: Surface[],
  rename: (surface: Surface, count: number) => string,
): Surface[] {
  return surfaces.map((surface, index) => {
    const isSame = ({ name }: Surface): boolean => name === surface.name;
    const count = surfaces.slice(0, index + 1).filter((other) => isSame(other)).length;
    const isRepeated = surfaces.filter((other) => isSame(other)).length > 1;
    return isRepeated ? { ...surface, name: rename(surface, count) } : surface;
  });
}

export function wayToward(bearing: number): string {
  return itemAt(WAYS, Math.round(withinTurn(bearing) / 45) % WAYS.length);
}

function withinTurn(degrees: number): number {
  return ((degrees % FULL_TURN) + FULL_TURN) % FULL_TURN;
}

function isBetween(value: number, low: number, high: number): boolean {
  return value > low && value < high;
}
