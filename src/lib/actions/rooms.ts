import { z } from "zod";

import { drawRooms } from "../draw/draw-rooms.ts";
import { tidyOutline } from "../draw/outlines.ts";
import type { DrawnRoom, Sketch } from "../draw/sketch.ts";
import type { NextRoom } from "../draw/walls-around.ts";
import type { Home } from "../home/home.ts";
import { withoutFurnitureIn } from "../home/without-furniture-in.ts";
import type { Level } from "../house/level.ts";
import { itemAt } from "../item-at.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome, Refused } from "./action.ts";
import { cornersInput, newRoomInput, roomKindInput, roomNameInput } from "./draw-inputs.ts";
import { findRoom } from "./find.ts";
import { floorInput, roomInput } from "./inputs.ts";
import { listNames, redrawLevel } from "./redraw.ts";
import type { Redrawn } from "./redraw.ts";

const MOST_AT_ONCE = 30;
const changedRoomInput = z
  .strictObject({
    id: roomInput,
    corners: cornersInput.optional(),
    name: roomNameInput.optional(),
    kind: roomKindInput.optional(),
  })
  .refine(
    ({ corners, name, kind }) => [corners, name, kind].some((value) => value !== undefined),
    "Say what to change about the room.",
  );
const addedInput = z.strictObject({ floor: floorInput, rooms: z.array(newRoomInput).min(1).max(MOST_AT_ONCE) });
const changedInput = z.strictObject({ floor: floorInput, rooms: z.array(changedRoomInput).min(1).max(MOST_AT_ONCE) });
const removedInput = z.strictObject({ floor: floorInput, rooms: z.array(roomInput).min(1).max(MOST_AT_ONCE) });

type ChangedRoom = z.infer<typeof changedRoomInput>;
type Redrawable = { level: Level; sketch: Sketch; next: NextRoom[] };

export const ROOM_ACTIONS = {
  "add-rooms": defineHomeChange(
    {
      description:
        "Adds rooms to a floor. Walls are put around them, and shared with the rooms beside them. A new room has no doors or windows yet: add those with add-openings. It's refused if rooms would overlap.",
      input: addedInput,
    },
    addRooms,
  ),
  "change-rooms": defineHomeChange(
    {
      description:
        "Changes the outline, the name or the kind of rooms on a floor. Give all rooms that change in one call: to move a wall between two rooms, give both with their new corners. Walls, doors and windows move along. Other rooms stay as they are. The id of a room changes with its name.",
      input: changedInput,
    },
    changeRooms,
  ),
  "remove-rooms": defineHomeChange(
    {
      description:
        "Takes rooms out of a floor, with the walls, doors, windows, furniture and paint that only they had. Rooms beside them stay as they are.",
      input: removedInput,
      isDestructive: true,
    },
    removeRooms,
  ),
};

function addRooms(home: Home, { floor, rooms }: z.infer<typeof addedInput>): HomeOutcome {
  const added = rooms.map((room) => ({ from: null, room: { ...room, corners: tidyOutline(room.corners) } }));
  const words = `added ${listNames(rooms.map(({ name }) => name))}`;
  return redrawLevel(home, floor, (level, sketch) =>
    redrawRooms({ level, sketch, next: [...keepAll(sketch), ...added] }, words),
  );
}

function changeRooms(home: Home, { floor, rooms }: z.infer<typeof changedInput>): HomeOutcome {
  return redrawLevel(home, floor, (level, sketch) => {
    const found = findAll(
      level,
      rooms.map(({ id }) => id),
    );
    if (found.refusal) {
      return found;
    }
    const wanted = new Map(found.indexes.map((index, order) => [index, itemAt(rooms, order)]));
    const next = sketch.rooms.map((room, from) => ({ from, room: reshape(room, wanted.get(from)) }));
    const names = found.indexes.map((index) => itemAt(sketch.rooms, index).name);
    const drawn = redrawRooms({ level, sketch, next }, `changed ${listNames(names)}`);
    return drawn.refusal ? drawn : relabelAll(drawn, wanted);
  });
}

function removeRooms(home: Home, { floor, rooms }: z.infer<typeof removedInput>): HomeOutcome {
  let gone: DrawnRoom[] = [];
  const changed = redrawLevel(home, floor, (level, sketch) => {
    const found = findAll(level, rooms);
    if (found.refusal) {
      return found;
    }
    gone = found.indexes.map((index) => itemAt(sketch.rooms, index));
    const next = keepAll(sketch).filter(({ room }) => !gone.includes(room));
    return redrawRooms({ level, sketch, next }, `removed ${listNames(gone.map(({ name }) => name))}`);
  });
  return changed.refusal ? changed : { ...changed, home: withoutFurnitureIn(changed.home, floor, gone) };
}

function redrawRooms({ level, sketch, next }: Redrawable, words: string): Refused | Redrawn {
  const drawn = drawRooms(sketch, next);
  if (drawn.refusal !== null) {
    return refuse(drawn.refusal);
  }
  const follow = (room: number): number | null => {
    const index = next.findIndex(({ from }) => from === room);
    return index === -1 ? null : index;
  };
  return {
    refusal: null,
    redrawing: { level, sketch: drawn.sketch, follow },
    words: `${words}${describeLost(drawn.lost)}`,
  };
}

function describeLost(lost: number): string {
  if (lost === 0) {
    return "";
  }
  return lost === 1 ? ", and one door or window went" : `, and ${lost} doors and windows went`;
}

function findAll(level: Level, ids: string[]): Refused | { refusal: null; indexes: number[] } {
  const indexes: number[] = [];
  for (const id of ids) {
    const found = findRoom(level, id);
    if (found.refusal) {
      return found;
    }
    if (indexes.includes(found.index)) {
      return refuse(`${id} is given twice.`);
    }
    indexes.push(found.index);
  }
  return { refusal: null, indexes };
}

function keepAll({ rooms }: Sketch): NextRoom[] {
  return rooms.map((room, from) => ({ from, room }));
}

function reshape(room: DrawnRoom, wanted: ChangedRoom | undefined): DrawnRoom {
  const kind = wanted?.kind ?? room.kind;
  const isMoved = wanted?.corners !== undefined || (kind === "outdoor") !== (room.kind === "outdoor");
  return isMoved ? { ...room, kind, corners: tidyOutline(wanted?.corners ?? room.corners) } : room;
}

function relabelAll({ redrawing, words }: Redrawn, wanted: Map<number, ChangedRoom>): Redrawn {
  const rooms = redrawing.sketch.rooms.map((room, index) => {
    const { name = room.name, kind = room.kind } = wanted.get(index) ?? {};
    return { ...room, name, kind };
  });
  return { refusal: null, redrawing: { ...redrawing, sketch: { ...redrawing.sketch, rooms } }, words };
}
