import type { ReactNode } from "react";

import { roomAt } from "../../../lib/house/room-at.ts";
import { placeOf, asShown } from "../../../lib/plan/furniture/arrange.ts";
import { asSentence, nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { boundsOf } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { formatExactLength, formatSides, parseLength } from "../../../lib/plan/units.ts";
import type { PieceOnPlan } from "../../stage/plan/piece-slot.ts";
import { EntryField } from "../draw/EntryField.tsx";

const FULL_TURN = 360;

export function PieceFacts({ piece, on: { level, floor }, arranging }: PieceOnPlan): ReactNode {
  const { units, onArrange } = arranging;
  const { at, angle } = placeOf(piece, floor);
  const room = level.placed.rooms[roomAt(level, at, null) ?? -1];
  const { left, top } = boundsOf(room?.corners ?? level.placed.rooms.flatMap(({ corners }) => corners));
  const isLength = (text: string): boolean => parseLength(text, units) !== null;

  function moveTo(place: Partial<Spot>): void {
    onArrange({ kind: "move", id: piece.id, at: { ...at, ...place }, angle });
  }

  return (
    <div className="piece-facts">
      <h2>{asSentence(nameOf(piece, units))}</h2>
      <p className="draw-hint">
        {formatSides(asShown(piece, floor), units)}
        {room && `, in ${room.name}`}
      </p>
      <div className="draw-fields">
        <EntryField
          label="From the left wall"
          value={formatExactLength(at.x - left, units)}
          isValid={isLength}
          onEnter={(text) => moveTo({ x: left + (parseLength(text, units) ?? 0) })}
        />
        <EntryField
          label="From the top wall"
          value={formatExactLength(at.z - top, units)}
          isValid={isLength}
          onEnter={(text) => moveTo({ z: top + (parseLength(text, units) ?? 0) })}
        />
        <EntryField
          label="Turned by"
          value={`${toDegrees(angle)}°`}
          isValid={(text) => !Number.isNaN(degreesIn(text))}
          onEnter={(text) => {
            onArrange({ kind: "turn", id: piece.id, angle: (degreesIn(text) * Math.PI) / 180 });
          }}
        />
      </div>
    </div>
  );
}

function degreesIn(text: string): number {
  return text.trim() === "" ? Number.NaN : Number(text.replace("°", ""));
}

function toDegrees(angle: number): number {
  return (Math.round((angle * 180) / Math.PI) + FULL_TURN * 2) % FULL_TURN;
}
