import { describePartOfHome, describeWholeHome } from "../home/describe-home.ts";
import type { OpenHome } from "../home/home.ts";
import { roomIdsOf } from "../home/room-ids.ts";
import type { Level } from "../house/level.ts";
import { MOST_DESCRIBED } from "./conversation.ts";

type Standing = { floor: number | null; room: number | null };
type Whereabouts = { mode: "plan" | "model" | "walk"; shown: number | null; pose: Standing | null };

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

function roomOf({ placed: { rooms } }: Level, { room }: Standing): { id: string; name: string } | null {
  const id = roomIdsOf(rooms)[room ?? -1];
  const name = rooms[room ?? -1]?.name;
  return id !== undefined && name !== undefined ? { id, name } : null;
}
