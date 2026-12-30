import type { ReactNode } from "react";

import type { CabinetPiece } from "../../lib/arrangement.ts";
import type { Cabinet, CabinetLook } from "../../lib/plan/furniture/cabinets.ts";
import { canHaveCountertop } from "../../lib/plan/furniture/countertops.ts";
import type { Arranging } from "../stage/plan/arranging.ts";
import { CabinetLooks } from "./CabinetLooks.tsx";
import { CabinetSizes } from "./CabinetSizes.tsx";
import { LookNote } from "./LookNote.tsx";
import type { OnPlan } from "./LookNote.tsx";
import { piecesInRoomOf } from "./pieces-in-room.ts";

type CabinetNoteProps = { piece: CabinetPiece; on: OnPlan; arranging: Arranging };

export function CabinetNote({ piece, on, arranging }: CabinetNoteProps): ReactNode {
  const { units, onArrange, onSay } = arranging;
  const { id, type, style } = piece;

  function changeSize({ size, bottom }: Cabinet): void {
    onArrange({ kind: "swap", id, piece: { ...piece, size, bottom } });
  }

  function changeLook(look: CabinetLook): void {
    onArrange({ kind: "restyle", ids: [id], look });
  }

  function useForAll(): void {
    const { countertop, ...fronts } = style;
    const shared = canHaveCountertop(type) ? { ...fronts, countertop } : fronts;
    const others = piecesInRoomOf(piece, on)
      .filter((other) => other.kind === "cabinet")
      .filter((other) => JSON.stringify(other.style) !== JSON.stringify({ ...other.style, ...shared }));
    if (others.length === 0) {
      onSay("All cabinets in this room have this style already");
    } else if (onArrange({ kind: "restyle", ids: others.map((other) => other.id), look: { style: shared } })) {
      onSay(`Changed ${others.length === 1 ? "1 cabinet" : `${others.length} cabinets`} in this room`);
    }
  }

  return (
    <LookNote piece={piece} on={on} units={units}>
      <CabinetSizes cabinet={piece} units={units} onChange={changeSize} />
      <CabinetLooks cabinet={piece} onChange={changeLook} />
      <button type="button" className="quiet" onClick={useForAll}>
        Use for all cabinets in this room
      </button>
    </LookNote>
  );
}
