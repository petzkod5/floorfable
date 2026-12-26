import type { Room } from "../model.ts";

const HALF = /1\/2|½/gu;
const HALF_BATH = /\bpowder\b|\bhalf[ -]?bath/iu;
const TOILET = /\btoilet|\bw\.?c\b|\blavatory\b/iu;
const PLACE_TO_WASH = /shower|bath/iu;
const NEXT_NAME = /[/&+,]/u;

export function isOnlyToilet({ name }: Pick<Room, "name">): boolean {
  if (HALF_BATH.test(name.replaceAll(HALF, "half"))) {
    return true;
  }
  return !PLACE_TO_WASH.test(name) && name.split(NEXT_NAME).every((part) => TOILET.test(part));
}
