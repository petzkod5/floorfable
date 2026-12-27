import type { WallChoice } from "../plan/saved-plan.ts";
import type { DrawnWall } from "./sketch.ts";

export function isByHand({ byHand = [] }: Pick<DrawnWall, "byHand">, choice: WallChoice): boolean {
  return byHand.includes(choice);
}

export function markByHand(wall: DrawnWall, choices: WallChoice[]): DrawnWall {
  const byHand = [...new Set([...(wall.byHand ?? []), ...choices])];
  return byHand.length > 0 ? { ...wall, byHand } : wall;
}

export function followRooms({ byHand = [], ...wall }: DrawnWall): DrawnWall {
  return markByHand(
    wall,
    byHand.filter((choice) => choice !== "line"),
  );
}

export function haveSameChoices(first: DrawnWall, second: DrawnWall): boolean {
  const [ours, theirs] = [first.byHand ?? [], second.byHand ?? []];
  return ours.length === theirs.length && ours.every((choice) => theirs.includes(choice));
}
