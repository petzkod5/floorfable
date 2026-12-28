import { checkHome } from "../../src/lib/home/check-home.ts";
import type { Home } from "../../src/lib/home/home.ts";
import type { Room } from "../../src/lib/plan/model.ts";
import type { Expected } from "./home-cases.ts";

export function listFaults(home: Home): string[] {
  return checkHome(home).problems.map(({ floor, room, problem }) => `floor ${floor}, ${room}: ${problem}`);
}

export function listMisses(home: Home, { floors, bedrooms, area, kinds = [], narrowestDoor = 0 }: Expected): string[] {
  const { levels } = home.house;
  const rooms = levels.flatMap(({ placed }) => placed.rooms);
  const size = areaOf(rooms);
  const beds = rooms.filter(({ kind }) => kind === "bedroom").length;
  const narrow = doorWidths(home).filter((width) => width < narrowestDoor).length;
  const missing = kinds.filter((kind) => rooms.every((room) => room.kind !== kind));
  return [
    ...missCount("floors", levels.length, floors),
    ...missCount("bedrooms", beds, bedrooms),
    ...(area && (size < area.from || size > area.to) ? [`${size.toFixed(0)} m², not ${area.from} to ${area.to}`] : []),
    ...(narrow > 0 ? [`${narrow} doors under ${narrowestDoor} m`] : []),
    ...missing.map((kind) => `no ${kind}`),
  ];
}

export function listChanges(before: Home, after: Home): string[] {
  const [old, now] = [roomsByName(before), roomsByName(after)];
  const names = new Set([...old.keys(), ...now.keys()]);
  return [...names].filter((name) => old.get(name) !== now.get(name));
}

export function areaOf(rooms: Room[]): number {
  return rooms.filter(({ kind }) => kind !== "outdoor").reduce((sum, { area }) => sum + area, 0);
}

function missCount(name: string, count: number, wanted = count): string[] {
  return count === wanted ? [] : [`${count} ${name}, not ${wanted}`];
}

function doorWidths({ house }: Home): number[] {
  const walls = house.levels.flatMap(({ placed }) => placed.walls);
  return walls.flatMap(({ openings }) =>
    openings.filter(({ kind }) => kind === "door").map(({ from, to }) => to - from),
  );
}

function roomsByName({ house }: Home): Map<string, string> {
  return new Map(
    house.levels.flatMap(({ storey, placed }) =>
      placed.rooms.map(({ name, corners }): [string, string] => [
        `${name} (floor ${storey})`,
        corners.map(({ x, z }) => `${x.toFixed(2)} ${z.toFixed(2)}`).join(", "),
      ]),
    ),
  );
}
