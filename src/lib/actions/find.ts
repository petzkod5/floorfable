import type { ArrangedPiece } from "../arrangement.ts";
import type { Home } from "../home/home.ts";
import { roomIdsOf } from "../home/room-ids.ts";
import { floorToArrange } from "../house/floor-to-arrange.ts";
import type { Level } from "../house/level.ts";
import { pieceOn } from "../plan/furniture/arrange.ts";
import type { FloorToArrange } from "../plan/furniture/arrange.ts";
import type { Room } from "../plan/model.ts";
import { refuse } from "./action.ts";
import type { Refused } from "./action.ts";

type Found<Thing> = (Thing & { refusal: null }) | Refused;
export type LevelToChange = { level: Level; floor: FloorToArrange };

export function findLevel({ house }: Home, storey: number): Found<{ level: Level }> {
  const level = house.levels.find((one) => one.storey === storey);
  if (level) {
    return { refusal: null, level };
  }
  const known = house.levels.map((one) => `${one.storey} (${one.name})`).join(", ");
  return refuse(`This home has no floor ${storey}. It has ${known}.`);
}

export function findFloor(home: Home, storey: number): Found<LevelToChange> {
  const found = findLevel(home, storey);
  return found.refusal ? found : { ...found, floor: floorToArrange(home.house, found.level) };
}

export function findPiece({ level, floor }: LevelToChange, id: string): Found<{ piece: ArrangedPiece }> {
  const piece = pieceOn(floor, id);
  return piece ? { refusal: null, piece } : refuse(`There's no furniture with the id ${id} on ${level.name}.`);
}

export function findRoom({ name, placed }: Level, id: string): Found<{ room: Room; index: number }> {
  const ids = roomIdsOf(placed.rooms);
  const index = ids.indexOf(id);
  const room = placed.rooms[index];
  return room
    ? { refusal: null, room, index }
    : refuse(`There's no room with the id ${id} on ${name}. It has ${ids.join(", ") || "no rooms"}.`);
}
