import type { Room } from "../../../lib/plan/model.ts";
import type { Home } from "../home.ts";

export function roomOnShow({ house, shown }: Home, room: number | null): Room | undefined {
  const level = shown === null ? undefined : house.levels[shown];
  return room === null ? undefined : level?.placed.rooms[room];
}
