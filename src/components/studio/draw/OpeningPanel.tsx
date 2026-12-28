import type { ReactNode } from "react";

import type { DrawnOpening } from "../../../lib/draw/sketch.ts";
import { lengthOf } from "../../../lib/draw/spans.ts";
import { stepOpening } from "../../../lib/draw/step-opening.ts";
import { describeWall } from "../../../lib/draw/wall-names.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import type { OpeningKind } from "../../../lib/plan/schema.ts";
import { formatExactLength, parseLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { Switch } from "../../Switch.tsx";
import { EntryField } from "./EntryField.tsx";
import { FrontDoorButton } from "./FrontDoorButton.tsx";
import { MoveOpeningButtons } from "./MoveOpeningButtons.tsx";
import type { DrawingControl } from "./use-drawing.ts";

type OpeningPanelProps = { drawing: DrawingControl; opening: DrawnOpening; units: Units };

const KINDS: { value: OpeningKind; label: string }[] = [
  { value: "door", label: "Door" },
  { value: "window", label: "Window" },
  { value: "passage", label: "Passage" },
];

export function OpeningPanel({ drawing, opening, units }: OpeningPanelProps): ReactNode {
  const { floor, openings } = drawing;
  const at = middleOf(opening);
  const width = lengthOf(opening);
  const { kind } = opening;
  const change = (changes: { kind: OpeningKind } | { width: number }): void => {
    openings.change({ name: "change-opening", input: { floor, at, ...changes } }, { kind, at, width, ...changes });
  };
  return (
    <div className="draw-room-form">
      <Switch label="What it is" options={KINDS} value={kind} onChange={(next) => change({ kind: next })} />
      <div className="draw-fields">
        <EntryField
          label="Width"
          value={formatExactLength(width, units)}
          isValid={(text) => parseLength(text, units) !== null}
          onEnter={(text) => {
            const typed = parseLength(text, units);
            if (typed !== null) {
              change({ width: typed });
            }
          }}
        />
        <OtherWall drawing={drawing} opening={opening} units={units} />
      </div>
      <MoveOpeningButtons
        opening={opening}
        units={units}
        onMove={(by) => {
          const next = stepOpening(drawing.sketch, { opening, at, by });
          const to = next.refusal === null ? next.to : at;
          openings.change({ name: "change-opening", input: { floor, at, to } }, { kind, at: to, width });
        }}
      />
      <div className="draw-buttons">
        {kind === "door" && <FrontDoorButton drawing={drawing} door={opening} />}
        <button type="button" onClick={() => drawing.board.openings.onRemove(opening)}>
          Remove this {kind}
        </button>
      </div>
    </div>
  );
}

function OtherWall({ drawing, opening, units }: OpeningPanelProps): ReactNode {
  const { floor, sketch, walls, openings } = drawing;
  const { kind } = opening;

  function moveTo(index: number): void {
    const wall = walls.all[index];
    if (wall) {
      const to = middleOf(wall.line);
      const edit = { name: "change-opening" as const, input: { floor, at: middleOf(opening), to } };
      openings.change(edit, { kind, at: to, width: lengthOf(opening) });
    }
  }

  return (
    <label className="draw-field">
      Move into
      <select value="" onChange={({ target }) => moveTo(Number(target.value))}>
        <option value="">Another wall</option>
        {walls.all.map((wall, index) => (
          <option key={`${wall.line.start.x},${wall.line.start.z},${wall.line.end.x}`} value={index}>
            {describeWall(wall, sketch, units)}
          </option>
        ))}
      </select>
    </label>
  );
}
