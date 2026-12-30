import type { OpeningDraft } from "../../../lib/draw/opening-draft.ts";
import type { DrawnOpening, Sketch } from "../../../lib/draw/sketch.ts";
import type { WallDraft } from "../../../lib/draw/wall-draft.ts";
import type { Stretch } from "../../../lib/draw/wall-stretches.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { OpeningKind } from "../../../lib/plan/schema.ts";

export type DrawTool = "choose" | "room" | "divide" | "wall" | OpeningKind | "close";
export type NewRoomDraft = { kind: "room"; corners: Spot[]; isOpen?: true };
export type RoomDraft = NewRoomDraft | { kind: "move"; room: number; by: Spot };
export type Draft =
  | RoomDraft
  | { kind: "divide"; room: number; from: Spot; to: Spot }
  | OpeningDraft
  | { kind: "close"; at: Spot }
  | WallDraft;
export type Built =
  | { level: Level; flooring: LaidFloor[]; refusal: null }
  | { level: null; flooring: null; refusal: string };
export type WallBoard = {
  all: Stretch[];
  chosen: Stretch | null;
  onChoose: (wall: Stretch | null) => void;
  onRemove: (wall: Stretch) => void;
  onLeave: () => void;
};
export type OpeningBoard = {
  all: DrawnOpening[];
  chosen: DrawnOpening | null;
  front: DrawnOpening | null;
  onChoose: (opening: DrawnOpening | null) => void;
  onRemove: (opening: DrawnOpening) => void;
  onLeave: () => void;
};
export type Drawing = {
  sketch: Sketch;
  isEmpty: boolean;
  traced: Level | null;
  tool: DrawTool;
  chosen: number | null;
  walls: WallBoard;
  openings: OpeningBoard;
  onChoose: (room: number | null) => void;
  onDraw: (draft: Draft) => void;
  onSay: (text: string) => void;
  build: (draft: Draft) => Built;
};

export type SketchTool = DrawTool | "area";
export type Sketching = Pick<Drawing, "sketch" | "walls" | "openings" | "onChoose" | "onDraw" | "onSay"> & {
  tool: SketchTool;
  build: (draft: Draft) => { refusal: string | null };
};

export function isOutlineTool(tool: SketchTool): boolean {
  return tool === "room" || tool === "area";
}

export function isOpeningDraft(draft: Draft): draft is OpeningDraft {
  return draft.kind === "opening" || draft.kind === "opening-move" || draft.kind === "opening-end";
}

export function isWallDraft(draft: Draft): draft is WallDraft {
  return draft.kind === "wall-move" || draft.kind === "wall-end" || draft.kind === "new-wall";
}
