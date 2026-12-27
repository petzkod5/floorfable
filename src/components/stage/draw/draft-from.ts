import { divideOutline } from "../../../lib/draw/divide-outline.ts";
import { drawRooms } from "../../../lib/draw/draw-rooms.ts";
import { shiftBy } from "../../../lib/draw/free-place.ts";
import { rectangle } from "../../../lib/draw/outline-around.ts";
import { USUAL_WIDTH, placeInWall } from "../../../lib/draw/place-in-wall.ts";
import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
import { snapShift, snapSpot, snappingTo } from "../../../lib/draw/snap.ts";
import type { WallDraft } from "../../../lib/draw/wall-draft.ts";
import { isInside, middleOf } from "../../../lib/plan/geometry.ts";
import type { Segment, Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { moveEndTo, moveWallBy, newWallAlong } from "./draft-wall.ts";
import type { Draft, Drawing } from "./drawing.ts";
import type { Grab } from "./grab.ts";
import { STEP } from "./steps.ts";

export type Stroke = { start: Spot; now: Spot; isFree: boolean; units: Units; reach: number; grab: Grab };
type OtherDraft = Exclude<Draft, WallDraft>;
type Shape = { corners: Spot[] | null; line: Segment | null; fault: string | null };

const FREE_STEP = 0.001;
const NEW_ROOM = { name: "The new room", kind: "other" as const };

export function draftFrom(drawing: Drawing, stroke: Stroke): Draft | null {
  const { tool, sketch } = drawing;
  if (tool === "choose") {
    return moveGrabbed(sketch, stroke);
  }
  if (tool === "room") {
    const { start, now } = snapped(sketch, stroke);
    return { kind: "room", corners: rectangle(start, now) };
  }
  if (tool === "divide") {
    return divideFrom(sketch, stroke);
  }
  if (tool === "wall") {
    return newWallAlong(sketch, stroke);
  }
  return tool === "close" ? { kind: "close", at: stroke.now } : { kind: "opening", opening: tool, at: stroke.now };
}

function moveGrabbed(sketch: Sketch, stroke: Stroke): Draft | null {
  const { grab } = stroke;
  if (grab?.kind === "wall") {
    return moveWallBy(sketch, grab.wall.line, stroke);
  }
  return grab?.kind === "end" ? moveEndTo(sketch, grab.line, stroke) : grab && moveFrom(sketch, grab.room, stroke);
}

function roomUnder({ rooms }: Sketch, spot: Spot): number | null {
  const index = rooms.findIndex(({ corners }) => isInside(spot, corners));
  return index === -1 ? null : index;
}

export function shapeOf(sketch: Sketch, draft: OtherDraft): Shape {
  if (draft.kind === "opening") {
    const { opening, at } = draft;
    const placed = placeInWall(sketch, { kind: opening, at, width: USUAL_WIDTH[opening] });
    return { corners: null, line: placed.refusal === null ? placed.opening : null, fault: placed.refusal };
  }
  if (draft.kind === "close") {
    return { corners: null, line: null, fault: null };
  }
  return draft.kind === "divide" ? shapeOfDivision(sketch, draft) : shapeOfRoom(sketch, draft);
}

function shapeOfDivision({ rooms }: Sketch, { room, from, to }: Extract<Draft, { kind: "divide" }>): Shape {
  const outline = rooms[room]?.corners ?? [];
  const halves = divideOutline(outline, { start: from, end: to });
  const [start, end] = [halves?.first.at(0), halves?.first.at(-1)];
  return start && end
    ? { corners: null, line: { start, end }, fault: null }
    : { corners: null, line: { start: from, end: to }, fault: "Draw the line across a room" };
}

function shapeOfRoom(sketch: Sketch, draft: Extract<Draft, { kind: "room" | "move" }>): Shape {
  const moved = draft.kind === "move" ? sketch.rooms[draft.room] : undefined;
  const corners = draft.kind === "room" ? draft.corners : shiftBy(moved?.corners ?? [], draft.by);
  const room = { ...(moved ?? NEW_ROOM), corners };
  const kept = sketch.rooms.map((one, from) => ({ from, room: one === moved ? room : one }));
  const { refusal } = drawRooms(sketch, moved ? kept : [...kept, { from: null, room }]);
  return { corners, line: null, fault: refusal === null ? null : shortReason(refusal) };
}

function moveFrom(sketch: Sketch, room: number, { start, now, isFree, units }: Stroke): Draft | null {
  const corners = sketch.rooms[room]?.corners;
  if (!corners) {
    return null;
  }
  const by = { x: now.x - start.x, z: now.z - start.z };
  const others = { walls: [], rooms: sketch.rooms.filter((_, index) => index !== room) };
  return { kind: "move", room, by: isFree ? by : snapShift(corners, by, snappingTo(others, STEP[units])) };
}

function divideFrom(sketch: Sketch, stroke: Stroke): Draft | null {
  const { start, now } = snapped(sketch, stroke);
  const isAcross = Math.abs(now.x - start.x) >= Math.abs(now.z - start.z);
  const straight = isAcross ? { x: now.x, z: start.z } : { x: start.x, z: now.z };
  const to = stroke.isFree ? now : straight;
  const room = roomUnder(sketch, middleOf({ start, end: to }));
  return room === null ? null : { kind: "divide", room, from: start, to };
}

function snapped(sketch: Sketch, { start, now, isFree, units }: Stroke): Pick<Stroke, "start" | "now"> {
  const snapping = isFree ? { across: [], down: [], step: FREE_STEP } : snappingTo(sketch, STEP[units]);
  return { start: snapSpot(start, snapping), now: snapSpot(now, snapping) };
}
