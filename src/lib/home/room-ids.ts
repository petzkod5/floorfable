import type { Room } from "../plan/model.ts";

const NAMELESS = "room";

export function roomIdsOf(rooms: Room[]): string[] {
  const taken = new Set<string>();
  return rooms.map(({ name }) => {
    const id = freeId(slugOf(name), taken);
    taken.add(id);
    return id;
  });
}

function slugOf(name: string): string {
  const words = name.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.join("-") || NAMELESS;
}

function freeId(slug: string, taken: Set<string>): string {
  let id = slug;
  for (let count = 2; taken.has(id); count++) {
    id = `${slug}-${count}`;
  }
  return id;
}
