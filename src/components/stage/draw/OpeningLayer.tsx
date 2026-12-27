import type { ReactNode } from "react";

import type { OpeningDraft } from "../../../lib/draw/opening-draft.ts";
import { gapsBeside } from "../../../lib/draw/opening-draft.ts";
import { describeOpening } from "../../../lib/draw/opening-names.ts";
import type { DrawnOpening, Sketch } from "../../../lib/draw/sketch.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import type { Drawing } from "./drawing.ts";
import { OpeningDraftMark } from "./OpeningDraftMark.tsx";
import type { OpeningKeys } from "./use-opening-keys.ts";
import { LengthMarks } from "./WallDraftMark.tsx";
import { LineHandles } from "./WallLines.tsx";

type Measures = { units: Units; pixelsPerMeter: number };
type OpeningLayerProps = Measures & {
  drawing: Drawing;
  keys: OpeningKeys;
  draft: OpeningDraft | null;
  after: Sketch | null;
  refusal: string | null;
  typed: string;
};

const WIDTH = 14;
const NAME_SIZE = 12;
const BESIDE_DOOR = 0.5;

export function OpeningLayer(props: OpeningLayerProps): ReactNode {
  const { drawing, keys, draft, after, refusal, typed, units, pixelsPerMeter } = props;
  const { sketch, openings, tool } = drawing;
  const { chosen } = openings;
  return (
    <>
      {tool === "choose" && (
        <OpeningLines drawing={drawing} keys={keys} units={units} pixelsPerMeter={pixelsPerMeter} />
      )}
      {draft && (
        <OpeningDraftMark
          draft={draft}
          before={sketch}
          built={after}
          refusal={refusal}
          typed={typed}
          units={units}
          pixelsPerMeter={pixelsPerMeter}
        />
      )}
      {!draft && openings.front && <FrontDoorMark door={openings.front} pixelsPerMeter={pixelsPerMeter} />}
      {!draft && chosen && (
        <>
          <LineHandles line={chosen} pixelsPerMeter={pixelsPerMeter} />
          <LengthMarks lines={gapsBeside(sketch, chosen)} units={units} pixelsPerMeter={pixelsPerMeter} />
        </>
      )}
    </>
  );
}

function OpeningLines({
  drawing,
  keys,
  units,
  pixelsPerMeter,
}: Measures & Pick<OpeningLayerProps, "drawing" | "keys">): ReactNode {
  const { sketch, openings } = drawing;
  return withKeys(openings.all, keyOf).map(({ key, item: opening }) => {
    const { start, end } = opening;
    const isChosen = opening === openings.chosen;
    return (
      <line
        key={key}
        className={isChosen ? "draw-opening chosen" : "draw-opening"}
        role="button"
        tabIndex={0}
        aria-pressed={isChosen}
        aria-label={describeOpening(opening, { sketch, units, isFront: opening === openings.front })}
        x1={start.x}
        y1={start.z}
        x2={end.x}
        y2={end.z}
        strokeWidth={WIDTH / pixelsPerMeter}
        onFocus={() => openings.onChoose(opening)}
        onBlur={() => keys.settle()}
        onKeyDown={(event) => keys.press(event, opening)}
      />
    );
  });
}

function FrontDoorMark({ door, pixelsPerMeter }: { door: DrawnOpening; pixelsPerMeter: number }): ReactNode {
  const { x, z } = middleOf(door);
  return (
    <text className="wall-length" x={x} y={z + BESIDE_DOOR} fontSize={NAME_SIZE / pixelsPerMeter}>
      Front door
    </text>
  );
}

function keyOf({ start, end }: DrawnOpening): string {
  return [start.x, start.z, end.x, end.z].map((place) => place.toFixed(2)).join(",");
}
