import type { ReactNode } from "react";

import type { FittedShowerPiece } from "../../lib/arrangement.ts";
import type { Size } from "../../lib/plan/furniture/catalog.ts";
import { SHOWER_LENGTHS, withEntranceThatFits } from "../../lib/plan/furniture/showers.ts";
import type { ShowerLook } from "../../lib/plan/furniture/showers.ts";
import { LookNote } from "../cabinets/LookNote.tsx";
import type { OnPlan } from "../cabinets/LookNote.tsx";
import { SizeChoices } from "../cabinets/SizeChoices.tsx";
import type { Arranging } from "../stage/plan/arranging.ts";
import { ShowerLooks } from "./ShowerLooks.tsx";

type ShowerNoteProps = { piece: FittedShowerPiece; on: OnPlan; arranging: Arranging };

export function ShowerNote({ piece, on, arranging: { units, onArrange } }: ShowerNoteProps): ReactNode {
  const { id, size } = piece;

  function changeSize(changed: Partial<Size>): void {
    onArrange({ kind: "swap", id, piece: withEntranceThatFits({ ...piece, size: { ...size, ...changed } }) });
  }

  function changeLook(look: ShowerLook): void {
    onArrange({ kind: "restyle-shower", ids: [id], look });
  }

  return (
    <LookNote piece={piece} on={on} units={units}>
      <SizeChoices size={size} sold={SHOWER_LENGTHS} units={units} onChange={changeSize} />
      <ShowerLooks shower={piece} onChange={changeLook} />
    </LookNote>
  );
}
