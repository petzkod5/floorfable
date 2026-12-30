import type { ReactNode } from "react";

import type { AppliancePiece } from "../../lib/arrangement.ts";
import { lengthsOnSale } from "../../lib/plan/furniture/appliances.ts";
import type { ApplianceLook } from "../../lib/plan/furniture/appliances.ts";
import type { Size } from "../../lib/plan/furniture/catalog.ts";
import { LookNote } from "../cabinets/LookNote.tsx";
import type { OnPlan } from "../cabinets/LookNote.tsx";
import { piecesInRoomOf } from "../cabinets/pieces-in-room.ts";
import { SizeChoices } from "../cabinets/SizeChoices.tsx";
import type { Arranging } from "../stage/plan/arranging.ts";
import { ApplianceLooks } from "./ApplianceLooks.tsx";

type ApplianceNoteProps = { piece: AppliancePiece; on: OnPlan; arranging: Arranging };

export function ApplianceNote({ piece, on, arranging }: ApplianceNoteProps): ReactNode {
  const { units, onArrange, onSay } = arranging;
  const { id, type, size, finish } = piece;

  function changeSize(changed: Partial<Size>): void {
    onArrange({ kind: "swap", id, piece: { ...piece, size: { ...size, ...changed } } });
  }

  function changeLook(look: ApplianceLook): void {
    onArrange({ kind: "refinish", ids: [id], look });
  }

  function useForAll(): void {
    const others = piecesInRoomOf(piece, on)
      .filter((other) => other.kind === "appliance")
      .filter((other) => other.finish !== finish);
    if (others.length === 0) {
      onSay("All appliances in this room have this finish already");
    } else if (onArrange({ kind: "refinish", ids: others.map((other) => other.id), look: { finish } })) {
      onSay(`Changed ${others.length === 1 ? "1 appliance" : `${others.length} appliances`} in this room`);
    }
  }

  return (
    <LookNote piece={piece} on={on} units={units}>
      <SizeChoices size={size} sold={lengthsOnSale(type)} units={units} onChange={changeSize} />
      <ApplianceLooks appliance={piece} onChange={changeLook} />
      <button type="button" className="quiet" onClick={useForAll}>
        Use for all appliances in this room
      </button>
    </LookNote>
  );
}
