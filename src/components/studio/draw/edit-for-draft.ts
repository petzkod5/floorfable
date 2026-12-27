import { freeName } from "../../../lib/draw/free-name.ts";
import { KIND_NAMES } from "../../../lib/draw/kind-names.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { RoomKind } from "../../../lib/plan/schema.ts";
import { isOpeningDraft, isWallDraft } from "../../stage/draw/drawing.ts";
import type { Draft } from "../../stage/draw/drawing.ts";
import type { HomeEdit } from "../home-history.ts";
import { editForOpening } from "./edit-for-opening.ts";
import { editForWall } from "./edit-for-wall.ts";

export type NewFloor = { storey: number; name: string };
export type Sheet = {
  floor: number;
  sketch: Sketch;
  ids: string[];
  isEmpty: boolean;
  newFloor: NewFloor | null;
  traced: Level | null;
  kind: RoomKind;
};

const FIRST_FLOOR = "Ground floor";

export function editForDraft(sheet: Sheet, draft: Draft): HomeEdit {
  const { floor, ids } = sheet;
  if (isWallDraft(draft)) {
    return editForWall(floor, draft);
  }
  if (draft.kind === "room") {
    return editForRoom(sheet, draft.corners);
  }
  if (isOpeningDraft(draft)) {
    return editForOpening(floor, draft);
  }
  if (draft.kind === "close") {
    return { name: "remove-openings", input: { floor, at: [draft.at] } };
  }
  const room = ids[draft.room] ?? "";
  return draft.kind === "move"
    ? { name: "move-room", input: { floor, room, by: draft.by } }
    : { name: "divide-room", input: { floor, room, from: draft.from, to: draft.to } };
}

export function storeyAddedBy({ name, input }: HomeEdit): number | null {
  if (name === "draw-floor") {
    return input.floor;
  }
  return name === "copy-floor" ? input.to : null;
}

export function editForRoom({ floor, sketch, isEmpty, newFloor, kind }: Sheet, corners: Spot[]): HomeEdit {
  const names = sketch.rooms.map(({ name }) => name);
  const rooms = [{ name: freeName(KIND_NAMES[kind], names), kind, corners }];
  if (newFloor) {
    return { name: "draw-floor", input: { floor, name: newFloor.name, rooms } };
  }
  return isEmpty
    ? { name: "draw-floor", input: { floor, name: FIRST_FLOOR, rooms }, words: "drew the first room" }
    : { name: "add-rooms", input: { floor, rooms } };
}
