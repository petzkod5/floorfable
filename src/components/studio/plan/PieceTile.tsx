import type { ReactNode } from "react";

import { FURNITURE } from "../../../lib/plan/furniture/catalog.ts";
import type { FurnitureType } from "../../../lib/plan/furniture/catalog.ts";
import { nameOfType } from "../../../lib/plan/furniture/describe-arranging.ts";
import { formatSides } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { isPointed } from "../../keys.ts";
import { PieceShape } from "../../stage/plan/PieceMark.tsx";
import { useTileDrag } from "./use-tile-drag.ts";

type PieceTileProps = { type: FurnitureType; units: Units; isInHand: boolean; onPick: (isPointed: boolean) => void };

const SMALLEST_VIEW = 1;
const MARGIN = 0.1;

export function PieceTile({ type, units, isInHand, onPick }: PieceTileProps): ReactNode {
  const { width, depth } = FURNITURE[type];
  const side = Math.max(width, depth, SMALLEST_VIEW) + MARGIN;
  const { onPointerDown, onPointerMove, onPointerLeave, onPointerUp } = useTileDrag(() => onPick(true));
  return (
    <button
      type="button"
      className="piece-tile"
      aria-current={isInHand}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerUp={onPointerUp}
      onClick={({ nativeEvent }) => onPick(isPointed(nativeEvent))}
    >
      <svg viewBox={`${-side / 2} ${-side / 2} ${side} ${side}`} aria-hidden="true">
        <g className="plan-piece">
          <PieceShape type={type} width={width} depth={depth} />
        </g>
      </svg>
      <strong>{nameOfType(type)}</strong>
      <span>{formatSides({ width, depth }, units)}</span>
    </button>
  );
}
