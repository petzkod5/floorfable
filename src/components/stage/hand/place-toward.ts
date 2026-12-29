import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { asShown } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, Place } from "../../../lib/plan/furniture/arrange.ts";
import { linesUpByItself } from "../../../lib/plan/furniture/cabinet-joints.ts";
import { isHanging } from "../../../lib/plan/furniture/hanging.ts";
import { hangAhead, placeAhead, spotAhead } from "../../../lib/plan/furniture/place-ahead.ts";
import type { Gaze } from "../../../lib/plan/furniture/place-ahead.ts";
import { snappingToRow } from "../../../lib/plan/furniture/snap-cabinet.ts";

export type PlaceToward = (gaze: Gaze, angle: number, isTurned: boolean) => Place;

export function placingAhead(floor: FloorToArrange, piece: ArrangedPiece): PlaceToward {
  const { walls, wallParts } = floor.footing;
  const shown = asShown(piece, floor);
  const toward = (gaze: Gaze, angle: number): Place => placeAhead(gaze, walls, { ...shown, angle });
  if (!linesUpByItself(piece)) {
    return toward;
  }
  const snap = snappingToRow(floor, piece);
  if (!isHanging(piece)) {
    return (gaze, angle, isTurned) => snap(toward(gaze, angle), isTurned);
  }
  return (gaze, angle) => {
    const onWall = hangAhead(gaze, wallParts, shown);
    return onWall ? snap(onWall) : { at: spotAhead(gaze), angle };
  };
}
