import { useMemo } from "react";
import type { ReactNode, RefObject } from "react";

import type { OpeningDraft } from "../../../lib/draw/opening-draft.ts";
import { sketchOf } from "../../../lib/draw/sketch.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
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
  wallDraft: WallDraft | null;
  openingDraft: OpeningDraft | null;
  built: Level | null;
  after: Sketch | null;
  refusal: string | null;
};

export function DrawSheet({ shown, board, drawing, units, pixelsPerMeter, ...stroke }: DrawSheetProps): ReactNode {
  const { house, level, pieces, coats, climbs } = shown;
  const floor = useMemo(() => floorToArrange(house, level), [house, level]);
  const keys = useWallKeys({ board, drawing, units });
  const openingKeys = useOpeningKeys({ board, drawing, units });
  const draft = stroke.draft ?? keys.draft ?? openingKeys.draft;
  const { wallDraft, openingDraft, built, after, refusal } = useBuilt(draft, drawing);
  return (
    <>
      {!drawing.isEmpty && (
        <g className="drawn-floor">
          <PlanDrawing level={built ?? level} climbs={climbs} pieces={pieces} floor={floor} coats={coats} />
        </g>
      )}
      <RoomMarks
        rooms={(after ?? drawing.sketch).rooms}
        chosen={drawing.chosen}
        units={units}
        pixelsPerMeter={pixelsPerMeter}
      />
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
      {draft && !isWallDraft(draft) && !isOpeningDraft(draft) && (
        <DraftMark draft={draft} sketch={drawing.sketch} units={units} pixelsPerMeter={pixelsPerMeter} />
      )}
    </>
  );
}

function sortDraft(draft: Draft | null): Pick<BuiltDraft, "wallDraft" | "openingDraft"> {
  return {
    wallDraft: draft && isWallDraft(draft) ? draft : null,
    openingDraft: draft && isOpeningDraft(draft) ? draft : null,
  };
}

function useBuilt(draft: Draft | null, drawing: Drawing): BuiltDraft {
  const { wallDraft, openingDraft } = sortDraft(draft);
  const drawn = wallDraft ?? openingDraft;
  const built = useMemo(() => drawn && drawing.build(drawn), [drawn, drawing]);
  const level = built?.level ?? null;
  const after = level && sketchOf(level.placed);
  return { wallDraft, openingDraft, built: level, after, refusal: built?.refusal ?? null };
}
