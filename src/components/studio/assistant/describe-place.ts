import { MOST_DESCRIBED } from "../../../lib/assistant/conversation.ts";
import { describePartOfHome, describeWholeHome } from "../../../lib/home/describe-home.ts";
import type { OpenHome } from "../../../lib/home/home.ts";
import { roomIdsOf } from "../../../lib/home/room-ids.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { SeenPose } from "../../stage/pose-store.ts";
import type { ViewMode } from "../../stage/view-mode.ts";

export type Whereabouts = { mode: ViewMode; shown: number | null; pose: SeenPose | null };

const NO_ROOM_TO_TELL = "This home is too big to describe here. Ask describe-home about one floor or room.";

export function describePlace(opened: OpenHome, { mode, shown, pose }: Whereabouts): string {
  const { levels } = opened.home.house;
  const level = levels[shown ?? -1];
  const person = {
    view: mode,
    floor: level?.storey ?? null,
    room: level && mode !== "model" && pose?.floor === shown ? roomOf(level, pose) : null,
  };
  const home = describeWholeHome(opened);
  const floor = level && describePartOfHome(opened, { level, room: null, skip: 0 });
  const longest = [
    { person, home, floor },
    { person, home },
    { person, note: NO_ROOM_TO_TELL },
  ]
    .map((facts) => JSON.stringify(facts))
    .find(({ length }) => length <= MOST_DESCRIBED);
  return longest ?? NO_ROOM_TO_TELL;
}

function roomOf({ placed: { rooms } }: Level, { room }: SeenPose): { id: string; name: string } | null {
  const id = roomIdsOf(rooms)[room ?? -1];
  const name = rooms[room ?? -1]?.name;
  return id !== undefined && name !== undefined ? { id, name } : null;
}
