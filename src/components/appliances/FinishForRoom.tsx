import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../lib/arrangement.ts";
import type { ApplianceFinish } from "../../lib/plan/furniture/appliances.ts";
import { finishOf } from "../../lib/plan/furniture/change-look.ts";
import type { OnPlan } from "../cabinets/LookNote.tsx";
import { piecesInRoomOf } from "../cabinets/pieces-in-room.ts";
import type { Arranging } from "../stage/plan/arranging.ts";

type FinishForRoomProps = { piece: ArrangedPiece; finish: ApplianceFinish; on: OnPlan; arranging: Arranging };

export function FinishForRoom({ piece, finish, on, arranging }: FinishForRoomProps): ReactNode {
  const { onArrange, onSay } = arranging;

  function useForAll(): void {
    const others = piecesInRoomOf(piece, on).filter((other) => ![null, finish].includes(finishOf(other)));
    if (others.length === 0) {
      onSay("All appliances in this room have this finish already");
    } else if (onArrange({ kind: "refinish", ids: others.map((other) => other.id), look: { finish } })) {
      onSay(`Changed ${others.length === 1 ? "1 appliance" : `${others.length} appliances`} in this room`);
    }
  }

  return (
    <button type="button" className="quiet" onClick={useForAll}>
      {piece.kind === "cabinet" ? "Use finish for all appliances in this room" : "Use for all appliances in this room"}
    </button>
  );
}
