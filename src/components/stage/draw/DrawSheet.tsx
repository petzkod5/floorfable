import { useMemo } from "react";
import type { ReactNode, RefObject } from "react";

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
import { isWallDraft } from "./drawing.ts";
import { RoomMarks } from "./RoomMarks.tsx";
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
  built: Level | null;
  after: Sketch | null;
  refusal: string | null;
};

export function DrawSheet({ shown, board, drawing, units, pixelsPerMeter, ...stroke }: DrawSheetProps): ReactNode {
  const { house, level, pieces, coats, climbs } = shown;
  const floor = useMemo(() => floorToArrange(house, level), [house, level]);
  const keys = useWallKeys({ board, drawing, units });
  const draft = stroke.draft ?? keys.draft;
  const { wallDraft, built, after, refusal } = useBuilt(draft, drawing);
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
      {draft && !isWallDraft(draft) && (
        <DraftMark draft={draft} sketch={drawing.sketch} units={units} pixelsPerMeter={pixelsPerMeter} />
      )}
    </>
  );
}

function useBuilt(draft: Draft | null, drawing: Drawing): BuiltDraft {
  const wallDraft = draft && isWallDraft(draft) ? draft : null;
  const built = useMemo(() => wallDraft && drawing.build(wallDraft), [wallDraft, drawing]);
  const level = built?.level ?? null;
  return { wallDraft, built: level, after: level && sketchOf(level.placed), refusal: built?.refusal ?? null };
}
