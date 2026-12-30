import type { ReactNode } from "react";

import { shortReason } from "../../../lib/draw/short-reason.ts";
import { findPathFault } from "../../../lib/draw/trace-outline.ts";
import { boundsOf } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { NewRoomMark } from "../draw/NewRoomMark.tsx";

type AreaDraftMarkProps = {
  corners: Spot[];
  isOpen: boolean;
  refusal: string | null;
  typed: string;
  units: Units;
  pixelsPerMeter: number;
};

const WORDS_SIZE = 14;
const ABOVE = 0.15;
const NO_ROOMS = { rooms: [] };

export function AreaDraftMark(props: AreaDraftMarkProps): ReactNode {
  const { corners, isOpen, refusal, typed, units, pixelsPerMeter } = props;
  const fault = isOpen ? findPathFault(NO_ROOMS, corners) : shortened(refusal);
  const { left, right, top } = boundsOf(corners);
  const size = WORDS_SIZE / pixelsPerMeter;
  return (
    <g className={fault === null ? "draft area-draft" : "draft area-draft refused"}>
      <NewRoomMark
        draft={isOpen ? { kind: "room", corners, isOpen } : { kind: "room", corners }}
        typed={typed}
        units={units}
        pixelsPerMeter={pixelsPerMeter}
      />
      <text x={(left + right) / 2} y={top - ABOVE - size} fontSize={size}>
        {fault}
      </text>
    </g>
  );
}

function shortened(refusal: string | null): string | null {
  return refusal === null ? null : shortReason(refusal);
}
