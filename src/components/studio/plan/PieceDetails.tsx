import Image from "next/image";
import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { FURNITURE } from "../../../lib/plan/furniture/catalog.ts";
import { nameOfType } from "../../../lib/plan/furniture/describe-arranging.ts";
import { PICTURE_SIZE, pictureOf } from "../../../lib/plan/furniture/picture-of.ts";
import { formatSize } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";

export function PieceDetails({ piece, units }: { piece: ArrangedPiece | null; units: Units }): ReactNode {
  return (
    <aside className="piece-details" aria-hidden="true">
      {piece?.kind === "simple" ? (
        <>
          <Image src={pictureOf(piece.type)} width={PICTURE_SIZE.width} height={PICTURE_SIZE.height} alt="" />
          <strong>{nameOfType(piece.type)}</strong>
          <span>{formatSize(FURNITURE[piece.type], units)}</span>
        </>
      ) : (
        <span>Point at a piece to see it here</span>
      )}
    </aside>
  );
}
