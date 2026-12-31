import { useMemo } from "react";
import type { ReactNode, RefObject } from "react";

import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { DrawnFloor } from "../draw/DrawSheet.tsx";
import { RoomMeasures } from "../draw/NewRoomMark.tsx";
import { PlanDrawing } from "../plan/PlanDrawing.tsx";
import { AreaDraftMark } from "./AreaDraftMark.tsx";
import { AreaMarks } from "./AreaMarks.tsx";
import { cornersOfDraft } from "./areas.ts";
import type { AreaDraft, Areas, BuiltAreas } from "./areas.ts";
import { useAreaKeys } from "./use-area-keys.ts";

type AreaSheetProps = {
  shown: DrawnFloor;
  board: RefObject<HTMLElement | null>;
  areas: Areas;
  draft: AreaDraft | null;
  typed: string;
  units: Units;
  pixelsPerMeter: number;
};

type Shown = { isOpen: boolean; built: BuiltAreas | typeof UNCHANGED; possible: AreaDraft | null };

const UNCHANGED = { flooring: null, refusal: null };

export function AreaSheet({ shown, board, areas, typed, units, pixelsPerMeter, ...stroke }: AreaSheetProps): ReactNode {
  const { house, level, pieces, coats, flooring, climbs } = shown;
  const floor = useMemo(() => floorToArrange(house, level), [house, level]);
  const keys = useAreaKeys({ board, areas, units });
  const draft = stroke.draft ?? keys.draft;
  const { isOpen, built, possible } = useBuilt(draft, areas);
  const { chosen, all, tool } = areas;
  return (
    <>
      <g className="drawn-floor">
        <PlanDrawing
          level={level}
          climbs={climbs}
          pieces={pieces}
          floor={floor}
          coats={coats}
          flooring={built.flooring ?? flooring}
          units={units}
        />
      </g>
      {tool === "edit" && <AreaMarks areas={areas} draft={possible} keys={keys} pixelsPerMeter={pixelsPerMeter} />}
      {draft && (
        <AreaDraftMark
          corners={cornersOfDraft(draft, all)}
          isOpen={isOpen}
          refusal={built.refusal}
          typed={typed}
          units={units}
          pixelsPerMeter={pixelsPerMeter}
        />
      )}
      {tool === "edit" && !draft && chosen && (
        <g className="draft">
          <RoomMeasures
            draft={{ kind: "room", corners: chosen.corners }}
            typed={typed}
            units={units}
            pixelsPerMeter={pixelsPerMeter}
          />
        </g>
      )}
    </>
  );
}

function useBuilt(draft: AreaDraft | null, areas: Areas): Shown {
  const isOpen = draft?.kind === "new" && draft.isOpen === true;
  const built = useMemo(() => (draft && !isOpen ? areas.build(draft) : UNCHANGED), [draft, isOpen, areas]);
  return { isOpen, built, possible: built.refusal === null ? draft : null };
}
