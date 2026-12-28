import { itemAt } from "../item-at.ts";
import type { RoomKind } from "../plan/schema.ts";
import { freeName, withoutNumber } from "./free-name.ts";

type Label = { name: string; kind: RoomKind };
type NewLabel = { name?: string | undefined; kind?: RoomKind | undefined };

export const KIND_NAMES: Record<RoomKind, string> = {
  living: "Living room",
  dining: "Dining room",
  kitchen: "Kitchen",
  bedroom: "Bedroom",
  bathroom: "Bathroom",
  hallway: "Hall",
  closet: "Closet",
  laundry: "Laundry",
  office: "Office",
  garage: "Garage",
  outdoor: "Terrace",
  other: "Room",
};

export function relabel(rooms: Label[], wanted: Map<number, NewLabel>): Label[] {
  const names = rooms.map(({ name }, index) => wanted.get(index)?.name ?? name);
  return rooms.map((room, index) => {
    const { name, kind = room.kind } = wanted.get(index) ?? {};
    if (name === undefined && kind !== room.kind && isNamedAfterKind(room)) {
      const taken = names.filter((_, place) => place !== index);
      names[index] = freeName(KIND_NAMES[kind], taken);
    }
    return { name: itemAt(names, index), kind };
  });
}

function isNamedAfterKind({ name, kind }: Label): boolean {
  return withoutNumber(name) === KIND_NAMES[kind];
}
