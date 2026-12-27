import { useMemo } from "react";
import type { ReactNode, RefObject } from "react";

import { sketchOf } from "../../../lib/draw/sketch.ts";
import type { DrawnRoom, Sketch } from "../../../lib/draw/sketch.ts";
import type { Climb } from "../../../lib/house/climbs.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import type { House } from "../../../lib/house/house.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { PlanDrawing } from "../plan/PlanDrawing.tsx";
import { DraftMark } from "./DraftMark.tsx";
import type { Draft, Drawing } from "./drawing.ts";
import { isWallDraft } from "./drawing.ts";
import { RoomMarks } from "./RoomMarks.tsx";
import { useRoomKeys } from "./use-room-keys.ts";
import { useWallKeys } from "./use-wall-keys.ts";
import { WallLayer } from "./WallLayer.tsx";

export type DrawnFloor = { house: House; level: Level; pieces: ShownPiece[]; coats: Coat[]; climbs: Climb[] };
type DrawSheetProps = {
  shown: DrawnFloor;
  board: RefObject<HTMLElement | null>;
  drawing: Drawing;
  draft: Draft | null;
  typed: string;
  units: Units;
  pixelsPerMeter: number;
};

type BuiltDraft = {
  built: Level | null;
  after: Sketch | null;
  rooms: DrawnRoom[];
  refusal: string | null;
};

export function DrawSheet({ shown, board, drawing, units, pixelsPerMeter, ...stroke }: DrawSheetProps): ReactNode {
  const { house, level, pieces, coats, climbs } = shown;
  const floor = useMemo(() => floorToArrange(house, level), [house, level]);
  const roomKeys = useRoomKeys(drawing, units);
  const keys = useWallKeys({ board, drawing, units });
  const draft = stroke.draft ?? keys.draft ?? roomKeys.draft;
  const { built, after, rooms, refusal } = useBuilt(draft, drawing);
  return (
    <>
      {!drawing.isEmpty && (
        <g className="drawn-floor">
          <PlanDrawing level={built ?? level} climbs={climbs} pieces={pieces} floor={floor} coats={coats} />
        </g>
      )}
      <RoomMarks drawing={drawing} rooms={rooms} keys={roomKeys} units={units} pixelsPerMeter={pixelsPerMeter} />
      <WallLayer
        drawing={drawing}
        keys={keys}
        draft={draft && isWallDraft(draft) ? draft : null}
        after={after}
        refusal={refusal}
        typed={stroke.typed}
        units={units}
        pixelsPerMeter={pixelsPerMeter}
      />
      {draft && !isWallDraft(draft) && (
        <DraftMark
          draft={draft}
          sketch={drawing.sketch}
          refusal={refusal}
          typed={stroke.typed}
          units={units}
          pixelsPerMeter={pixelsPerMeter}
        />
      )}
    </>
  );
}

function useBuilt(draft: Draft | null, drawing: Drawing): BuiltDraft {
  const built = useMemo(() => (draft && isShownBuilt(draft) ? drawing.build(draft) : null), [draft, drawing]);
  const level = built?.level ?? null;
  const after = level && sketchOf(level.placed);
  const { rooms } = draft?.kind === "room" || !after ? drawing.sketch : after;
  return { built: level, after, rooms, refusal: built?.refusal ?? null };
}

function isShownBuilt(draft: Draft): boolean {
  return isWallDraft(draft) || draft.kind === "move" || (draft.kind === "room" && draft.isOpen !== true);
}
