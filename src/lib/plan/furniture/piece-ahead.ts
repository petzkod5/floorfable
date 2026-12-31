import type { ArrangedPiece } from "../../arrangement.ts";
import { footprint, wallBox } from "../box.ts";
import type { Box } from "../box.ts";
import { crossBox, isAhead } from "../first-wall.ts";
import type { Segment } from "../geometry.ts";
import type { Plan } from "../model.ts";
import { away } from "../path.ts";
import { forward } from "../walk.ts";
import { wallPieces } from "../walls.ts";
import { asShown } from "./arrange.ts";
import type { FloorToArrange } from "./arrange.ts";
import type { Gaze } from "./place-ahead.ts";

type Block = { box: Box; bottom: number; top: number };
export type SeenPiece = Block & { piece: ArrangedPiece };
export type Sights = { pieces: SeenPiece[]; walls: Block[] };
type LineOfSight = Segment & { eye: number; rise: number };
type Stretch = { from: number; to: number };

const ARM_REACH = 3;

export function sightsOn(floor: FloorToArrange, { walls }: Plan): Sights {
  return {
    pieces: floor.onShow.pieces.map((piece) => {
      const shown = asShown(piece, floor);
      const { bottom, height } = shown;
      return { piece, box: footprint(shown), bottom, top: bottom + height };
    }),
    walls: walls.flatMap((wall) =>
      wallPieces(wall).map((part) => ({
        box: wallBox(wall, part),
        bottom: part.bottom,
        top: part.bottom === 0 ? Infinity : part.top,
      })),
    ),
  };
}

export function pieceAhead({ person, eye, heading, pitch }: Gaze, { pieces, walls }: Sights): SeenPiece | null {
  const end = away(person, forward(heading), ARM_REACH * Math.cos(pitch));
  const line = { start: person, end, eye, rise: ARM_REACH * Math.sin(pitch) };
  let nearest = Math.min(...walls.map((wall) => reachTo(line, wall)));
  let seen: SeenPiece | null = null;
  for (const piece of pieces) {
    const reach = reachTo(line, piece);
    if (reach < nearest) {
      nearest = reach;
      seen = piece;
    }
  }
  return seen;
}

function reachTo(line: LineOfSight, block: Block): number {
  const across = crossBox(line, block.box);
  if (!across) {
    return Infinity;
  }
  const upright = crossHeight(line, block);
  const from = Math.max(across.from, upright.from);
  return from <= Math.min(across.to, upright.to) && isAhead({ from }) ? from : Infinity;
}

function crossHeight({ eye, rise }: LineOfSight, { bottom, top }: Block): Stretch {
  if (rise === 0) {
    const isLevelWith = eye >= bottom && eye <= top;
    return { from: isLevelWith ? -Infinity : Infinity, to: isLevelWith ? Infinity : -Infinity };
  }
  const ends = [(bottom - eye) / rise, (top - eye) / rise];
  return { from: Math.min(...ends), to: Math.max(...ends) };
}
