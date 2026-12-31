import type { ReactNode } from "react";

import { MOST_AREAS } from "../../../lib/plan/flooring/flooring.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { Areas } from "../../stage/areas/areas.ts";
import { ColorChip } from "../../stage/edit/ColorChip.tsx";
import { AreaButtons } from "./AreaButtons.tsx";
import { NewAreaForm } from "./NewAreaForm.tsx";
import type { AreasControl } from "./use-areas.ts";

type AreaToolsProps = { areas: AreasControl; units: Units };

const DRAW_HINT =
  "Drag across the plan, or click corner after corner. It can lie in one room or cross several. Hold Alt to place it freely.";
const EDIT_HINT = "Drag an area to move it, or a side or a corner of the chosen one to reshape it.";
const NONE_YET = "There are no areas on this floor yet. Choose New area to draw one.";

export function AreaTools({ areas: { board, level }, units }: AreaToolsProps): ReactNode {
  if (!board || !level) {
    return null;
  }
  if (board.tool === "draw") {
    return (
      <>
        <p className="flooring-hint">{DRAW_HINT}</p>
        <NewAreaForm board={board} level={level} units={units} />
      </>
    );
  }
  return (
    <>
      <p className="flooring-hint">{board.all.length > 0 ? EDIT_HINT : NONE_YET}</p>
      {board.chosen && <AreaButtons board={board} area={board.chosen} units={units} />}
      <AreaList board={board} />
    </>
  );
}

function AreaList({ board: { all, chosen, onChoose } }: { board: Areas }): ReactNode {
  return (
    all.length > 0 && (
      <ul className="room-list" aria-label={`Areas, at most ${MOST_AREAS}`}>
        {all.map((area) => (
          <li key={area.id}>
            <button type="button" aria-pressed={area === chosen} onClick={() => onChoose(area.id)}>
              <ColorChip color={area.color} />
              <span className="area-name">{area.name}</span>
            </button>
          </li>
        ))}
      </ul>
    )
  );
}
