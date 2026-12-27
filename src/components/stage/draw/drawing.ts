import type { Sketch } from "../../../lib/draw/sketch.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { OpeningKind } from "../../../lib/plan/schema.ts";

export type DrawTool = "choose" | "room" | "divide" | OpeningKind | "close";
export type Draft =
  | { kind: "room"; corners: Spot[] }
  | { kind: "move"; room: number; by: Spot }
  | { kind: "divide"; room: number; from: Spot; to: Spot }
  | { kind: "opening"; opening: OpeningKind; at: Spot }
  | { kind: "close"; at: Spot };
export type Drawing = {
  sketch: Sketch;
  isEmpty: boolean;
  traced: Level | null;
  tool: DrawTool;
  chosen: number | null;
  onChoose: (room: number | null) => void;
  onDraw: (draft: Draft) => void;
};
