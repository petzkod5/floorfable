import type { ReactNode } from "react";

import type { AppliancePiece } from "../../lib/arrangement.ts";
import type { ApplianceLook, ApplianceSizing } from "../../lib/plan/furniture/appliances.ts";
import { LookNote } from "../cabinets/LookNote.tsx";
import type { OnPlan } from "../cabinets/LookNote.tsx";
import { piecesInRoomOf } from "../cabinets/pieces-in-room.ts";
import type { Arranging } from "../stage/plan/arranging.ts";
import { ApplianceLooks } from "./ApplianceLooks.tsx";
import { ApplianceSizes } from "./ApplianceSizes.tsx";

type ApplianceNoteProps = { piece: AppliancePiece; on: OnPlan; arranging: Arranging };

export function ApplianceNote({ piece, on, arranging }: ApplianceNoteProps): ReactNode {
  const { units, onArrange, onSay } = arranging;
  const { id, finish } = piece;

  function changeSize(changed: ApplianceSizing): void {
    onArrange({ kind: "swap", id, piece: { ...piece, ...changed } });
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
      <ApplianceSizes appliance={piece} units={units} onChange={changeSize} />
      <ApplianceLooks appliance={piece} onChange={changeLook} />
      <button type="button" className="quiet" onClick={useForAll}>
        Use for all appliances in this room
      </button>
    </LookNote>
  );
}
