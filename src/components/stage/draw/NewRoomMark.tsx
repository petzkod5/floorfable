import type { ReactNode } from "react";

import { lengthOf } from "../../../lib/draw/spans.ts";
import { sidesOfPath } from "../../../lib/draw/trace-outline.ts";
import { centroidOf, edgesOf, middleOf, polygonArea } from "../../../lib/plan/geometry.ts";
import { formatArea, formatExactLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { pointsOf } from "../plan/shapes.ts";
import type { NewRoomDraft } from "./drawing.ts";

type NewRoomMarkProps = { draft: NewRoomDraft; typed: string; units: Units; pixelsPerMeter: number };

const HANDLE = 7;
const AREA_SIZE = 14;
const LENGTH_SIZE = 12;
const SHORTEST_NAMED = 40;
const SMALLEST_NAMED = 0.1;

export function NewRoomMark({ draft, typed, units, pixelsPerMeter }: NewRoomMarkProps): ReactNode {
  const points = pointsOf(draft.corners);
  const [first] = draft.corners;
  return (
    <>
      <polygon className={draft.isOpen ? "open" : undefined} points={points} />
      {draft.isOpen && <polyline points={points} />}
      {draft.isOpen && first && (
        <circle className="draw-handle" cx={first.x} cy={first.z} r={HANDLE / pixelsPerMeter} />
      )}
      <RoomMeasures draft={draft} typed={typed} units={units} pixelsPerMeter={pixelsPerMeter} />
    </>
  );
}

export function RoomMeasures({ draft, typed, units, pixelsPerMeter }: NewRoomMarkProps): ReactNode {
  const { corners, isOpen = false } = draft;
  const sides = isOpen ? sidesOfPath(corners) : edgesOf(corners);
  const area = polygonArea(corners);
  const middle = centroidOf(corners);
  return (
    <>
      {withKeys(sides, ({ start }) => `${start.x},${start.z}`).map(({ key, item: side }, index) => {
        const { x, z } = middleOf(side);
        const isTyped = isOpen && typed !== "" && index === sides.length - 1;
        return (
          (isTyped || lengthOf(side) * pixelsPerMeter > SHORTEST_NAMED) && (
            <text key={key} className="wall-length" x={x} y={z} fontSize={LENGTH_SIZE / pixelsPerMeter}>
              {isTyped ? `${typed}|` : formatExactLength(lengthOf(side), units)}
            </text>
          )
        );
      })}
      {area > SMALLEST_NAMED && (
        <text x={middle.x} y={middle.z} fontSize={AREA_SIZE / pixelsPerMeter}>
          {formatArea(area, units)}
        </text>
      )}
    </>
  );
}
