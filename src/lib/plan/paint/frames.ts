import type { Opening, Wall } from "../model.ts";
import type { OpeningKind } from "../schema.ts";
import { goesOnAbove, openingsIn, pointOnWall, WALL_HEIGHT } from "../walls.ts";
import type { WallPiece } from "../walls.ts";
import type { PaintTarget } from "./coats.ts";

type Frame = PaintTarget & { opening: Opening };
type FrameSides = Record<"start" | "end" | "top" | "bottom", PaintTarget | null>;

const NAMES: Record<OpeningKind, string> = { door: "Door frame", window: "Window frame", passage: "Passage frame" };

export function framesIn(wall: Wall): Frame[] {
  const framed = openingsIn(wall).filter((opening) => !goesOnAbove(opening));
  return framed.map((opening) => ({
    opening,
    name: NAMES[opening.kind],
    at: { ...pointOnWall(wall, (opening.from + opening.to) / 2), part: "frame" },
  }));
}

export function framesBeside({ from, to, bottom, top }: WallPiece, frames: Frame[]): FrameSides {
  const around = frames.find(({ opening }) => from >= opening.from && to <= opening.to) ?? null;
  return {
    start: around ? null : (frames.find(({ opening }) => opening.to === from) ?? null),
    end: around ? null : (frames.find(({ opening }) => opening.from === to) ?? null),
    top: top < WALL_HEIGHT ? around : null,
    bottom: bottom > 0 ? around : null,
  };
}
