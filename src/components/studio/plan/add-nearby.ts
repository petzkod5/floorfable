import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import { nearestPlace } from "../../../lib/house/nearest-place.ts";
import { describeEdit, nameOf, oneOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Room } from "../../../lib/plan/model.ts";
import type { Homes } from "../use-homes.ts";
import { arrangeOn } from "./arrange-on.ts";

type Addition = { piece: ArrangedPiece; angle: number | null; say: (text: string) => void };

export function addNearby(homes: Homes, { piece, angle, say }: Addition): boolean {
  const { house, shown } = homes.home;
  const level = shown === null ? undefined : house.levels[shown];
  const person = homes.poses.get();
  if (!level || !person) {
    return false;
  }
  const floor = floorToArrange(house, level);
  const place = nearestPlace({ level, floor, piece, person, angle });
  if (!place) {
    say(describeLack(piece, level.placed.rooms[person.room ?? -1]));
    return false;
  }
  const edit = { kind: "add", piece, ...place } as const;
  const isAdded = arrangeOn(homes, say)?.(edit) === true;
  if (isAdded) {
    say(asSentence(describeEdit(edit, floor)));
  }
  return isAdded;
}

function describeLack(piece: ArrangedPiece, room: Room | undefined): string {
  return `There's no free place for ${oneOf(nameOf(piece))} ${room ? `in ${room.name}` : "here"}`;
}

function asSentence(words: string): string {
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}
