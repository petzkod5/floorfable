import { useMemo } from "react";
import type { ReactNode, RefObject } from "react";

import type { OpeningDraft } from "../../../lib/draw/opening-draft.ts";
import { sketchOf } from "../../../lib/draw/sketch.ts";
import type { DrawnRoom, Sketch } from "../../../lib/draw/sketch.ts";
import type { WallDraft } from "../../../lib/draw/wall-draft.ts";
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
import { isOpeningDraft, isWallDraft } from "./drawing.ts";
import { OpeningLayer } from "./OpeningLayer.tsx";
import { RoomMarks } from "./RoomMarks.tsx";
import { useOpeningKeys } from "./use-opening-keys.ts";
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

type SortedDraft = {
  wallDraft: WallDraft | null;
  openingDraft: OpeningDraft | null;
  otherDraft: Exclude<Draft, WallDraft | OpeningDraft> | null;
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
  const openingKeys = useOpeningKeys({ board, drawing, units });
  const draft = stroke.draft ?? keys.draft ?? openingKeys.draft ?? roomKeys.draft;
  const { built, after, rooms, refusal } = useBuilt(draft, drawing);
  const { wallDraft, openingDraft, otherDraft } = sortDraft(draft);
  return (
    <>
      {!drawing.isEmpty && (
        <g className="drawn-floor">
          <PlanDrawing
            level={built ?? level}
            climbs={climbs}
            pieces={pieces}
            floor={floor}
            coats={coats}
            units={units}
          />
        </g>
      )}
      <RoomMarks drawing={drawing} rooms={rooms} keys={roomKeys} units={units} pixelsPerMeter={pixelsPerMeter} />
      <WallLayer
        drawing={drawing}
        keys={keys}
        draft={wallDraft}
        after={after}
        refusal={refusal}
        typed={stroke.typed}
        units={units}
        pixelsPerMeter={pixelsPerMeter}
      />
      <OpeningLayer
        drawing={drawing}
        keys={openingKeys}
        draft={openingDraft}
        after={after}
        refusal={refusal}
        typed={stroke.typed}
        units={units}
        pixelsPerMeter={pixelsPerMeter}
      />
      {otherDraft && (
        <DraftMark
          draft={otherDraft}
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

function sortDraft(draft: Draft | null): SortedDraft {
  const none: SortedDraft = { wallDraft: null, openingDraft: null, otherDraft: null };
  if (!draft) {
    return none;
  }
  if (isWallDraft(draft)) {
    return { ...none, wallDraft: draft };
  }
  return isOpeningDraft(draft) ? { ...none, openingDraft: draft } : { ...none, otherDraft: draft };
}

function useBuilt(draft: Draft | null, drawing: Drawing): BuiltDraft {
  const built = useMemo(() => (draft && isShownBuilt(draft) ? drawing.build(draft) : null), [draft, drawing]);
  const level = built?.level ?? null;
  const after = level && sketchOf(level.placed);
  const { rooms } = draft?.kind === "room" || !after ? drawing.sketch : after;
  return { built: level, after, rooms, refusal: built?.refusal ?? null };
}

function isShownBuilt(draft: Draft): boolean {
  return (
    isWallDraft(draft) ||
    isOpeningDraft(draft) ||
    draft.kind === "move" ||
    (draft.kind === "room" && draft.isOpen !== true)
  );
}
