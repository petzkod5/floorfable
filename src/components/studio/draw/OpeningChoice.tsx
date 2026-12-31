import type { ReactNode } from "react";

import { describeOpening } from "../../../lib/draw/opening-names.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { OpeningPanel } from "./OpeningPanel.tsx";
import type { DrawingControl } from "./use-drawing.ts";

export function OpeningChoice({ drawing, units }: { drawing: DrawingControl; units: Units }): ReactNode {
  const { sketch, board } = drawing;
  const { all, chosen, front, onChoose } = board.openings;
  return (
    <>
      <label className="draw-field">
        Door or window
        <select
          value={chosen ? all.indexOf(chosen) : ""}
          onChange={({ target }) => onChoose(target.value === "" ? null : (all[Number(target.value)] ?? null))}
        >
          <option value="">Choose a door or window</option>
          {all.map((opening, index) => {
            const { x, z } = middleOf(opening);
            return (
              <option key={`${x},${z}`} value={index}>
                {describeOpening(opening, { sketch, units, isFront: opening === front })}
              </option>
            );
          })}
        </select>
      </label>
      {chosen && <OpeningPanel drawing={drawing} opening={chosen} units={units} />}
    </>
  );
}
