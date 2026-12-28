import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import type { Level } from "../../../lib/house/level.ts";
import { nearestPlace } from "../../../lib/house/nearest-place.ts";
import { asSentence, describeEdit, nameOf, oneOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Room } from "../../../lib/plan/model.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { Home } from "../home.ts";
import { arrangeOn } from "./arrange-on.ts";
import type { ArrangeOptions } from "./arrange-on.ts";

type Addition = { piece: ArrangedPiece; angle: number | null };

export function addNearby(options: ArrangeOptions, { piece, angle }: Addition): boolean {
  const { homes, units, say } = options;
  const level = levelOnShow(homes.home);
  const person = homes.poses.get();
  if (!level || !person) {
    return false;
  }
  const floor = floorToArrange(homes.home.house, level);
  const place = nearestPlace({ level, floor, piece, person, angle });
  if (!place) {
    say(describeLack(piece, level.placed.rooms[person.room ?? -1], units));
    return false;
  }
  const edit = { kind: "add", piece, ...place } as const;
  const isAdded = arrangeOn(options)?.(edit) === true;
  if (isAdded) {
    say(asSentence(describeEdit(edit, floor, units)));
  }
  return isAdded;
}

function levelOnShow({ house, shown }: Home): Level | undefined {
  return shown === null ? undefined : house.levels[shown];
}

function describeLack(piece: ArrangedPiece, room: Room | undefined, units: Units): string {
  return `There's no free place for ${oneOf(nameOf(piece, units))} ${room ? `in ${room.name}` : "here"}`;
}
