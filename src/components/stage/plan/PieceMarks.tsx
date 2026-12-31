import { memo, useMemo } from "react";
import type { ReactNode } from "react";

import type { Level } from "../../../lib/house/level.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { misplacedOn } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { describePieces } from "./describe-plan.ts";
import { PieceMark } from "./PieceMark.tsx";
import { lowestFirst } from "./shapes.ts";

type PieceMarksProps = { level: Level; pieces: ShownPiece[]; floor: FloorToArrange; units: Units };

export const PieceMarks = memo<PieceMarksProps>(DrawnPieces);

function DrawnPieces({ level, pieces, floor, units }: PieceMarksProps): ReactNode {
  const misplaced = useMemo(() => misplacedOn(floor), [floor]);
  const labels = useMemo(() => describePieces(level, { floor, misplaced, units }), [level, floor, misplaced, units]);
  return lowestFirst(pieces).map((piece) => {
    const index = pieces.indexOf(piece);
    const { id } = itemAt(floor.onShow.pieces, index);
    return <PieceMark key={id} id={id} label={itemAt(labels, index)} piece={piece} isMisplaced={misplaced.has(id)} />;
  });
}
