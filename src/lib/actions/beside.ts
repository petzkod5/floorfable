import { z } from "zod";

import type { ArrangedPiece } from "../arrangement.ts";
import type { Place } from "../plan/furniture/arrange.ts";
import { jointBeside, linesUpByItself } from "../plan/furniture/cabinet-joints.ts";
import { flushPlace } from "../plan/furniture/snap-cabinet.ts";
import type { Spot } from "../plan/geometry.ts";
import { refuse } from "./action.ts";
import type { Refused } from "./action.ts";
import { findPiece } from "./find.ts";
import type { LevelToChange } from "./find.ts";
import { angleInput, pieceIdInput, spotInput, toRadians } from "./inputs.ts";

const besideInput = z
  .strictObject({
    id: pieceIdInput,
    side: z.enum(["left", "right"]).describe("The side of that piece to stand on, seen from its front."),
  })
  .describe(
    "Instead of at and angle: puts a cabinet, kitchen appliance or glass shower flush beside another one, turned to go on with its row. Works for cabinets, appliances, glass showers and the simple fridge, stove, sink, washer and dryer. The left side of a corner cabinet is around the corner, so the row goes on along the other wall there.",
  );

export const whereInput = {
  at: spotInput.optional(),
  angle: angleInput.optional(),
  beside: besideInput.optional(),
};

type Where = {
  at?: Spot | undefined;
  angle?: number | undefined;
  beside?: z.infer<typeof besideInput> | undefined;
};

export function choosePlace(
  on: LevelToChange,
  piece: ArrangedPiece,
  { at, angle, beside }: Where,
): (Place & { refusal?: never }) | Refused {
  if (at && !beside) {
    return { at, angle: angle === undefined ? piece.angle : toRadians(angle) };
  }
  if (beside && !at && angle === undefined) {
    return placeBeside(on, piece, beside);
  }
  return refuse("Say where it goes: either at, with an angle if you like, or beside alone.");
}

function placeBeside(
  on: LevelToChange,
  piece: ArrangedPiece,
  { id, side }: z.infer<typeof besideInput>,
): Place | Refused {
  const found = findPiece(on, id);
  if (found.refusal) {
    return found;
  }
  const neighbor = found.piece;
  return neighbor.id !== piece.id && linesUpByItself(piece) && linesUpByItself(neighbor)
    ? flushPlace(on.floor, piece, jointBeside(on.floor, piece, { neighbor, side }))
    : refuse(
        "Only cabinets, appliances, glass showers and the simple fridge, stove, sink, washer and dryer can go beside one another.",
      );
}
