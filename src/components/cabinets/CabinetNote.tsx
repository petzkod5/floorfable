import type { ReactNode } from "react";

import type { CabinetPiece } from "../../lib/arrangement.ts";
import type { Cabinet, CabinetLook } from "../../lib/plan/furniture/cabinets.ts";
import { withLook } from "../../lib/plan/furniture/change-look.ts";
import type { LookEdit } from "../../lib/plan/furniture/change-look.ts";
import { canHaveCountertop } from "../../lib/plan/furniture/countertops.ts";
import { countStyled } from "../../lib/plan/furniture/describe-arranging.ts";
import { FinishForRoom } from "../appliances/FinishForRoom.tsx";
import type { Arranging } from "../stage/plan/arranging.ts";
import { CabinetLooks } from "./CabinetLooks.tsx";
import { CabinetSizes } from "./CabinetSizes.tsx";
import { LookNote } from "./LookNote.tsx";
import type { OnPlan } from "./LookNote.tsx";
import { piecesInRoomOf } from "./pieces-in-room.ts";

type CabinetNoteProps = { piece: CabinetPiece; on: OnPlan; arranging: Arranging };

export function CabinetNote({ piece, on, arranging }: CabinetNoteProps): ReactNode {
  const { units, onArrange, onSay } = arranging;
  const { id, type, style, finish } = piece;

  function changeSize({ size, bottom }: Cabinet): void {
    onArrange({ kind: "swap", id, piece: { ...piece, size, bottom } });
  }

  function changeLook(look: CabinetLook): void {
    onArrange({ kind: "restyle", ids: [id], look });
  }

  function useForAll(): void {
    const { countertop, ...fronts } = style;
    const shared = canHaveCountertop(type) ? { ...fronts, countertop } : fronts;
    const pieces = piecesInRoomOf(piece, on);
    const edit: LookEdit = { kind: "restyle", ids: pieces.map((one) => one.id), look: { style: shared } };
    const others = pieces.filter((other) => withLook(other, edit) !== other);
    if (others.length === 0) {
      onSay("All cabinets in this room have this style already");
    } else if (onArrange({ ...edit, ids: others.map((other) => other.id) })) {
      onSay(`Changed ${countStyled(others)} in this room`);
    }
  }

  return (
    <LookNote piece={piece} on={on} units={units}>
      <CabinetSizes cabinet={piece} units={units} onChange={changeSize} />
      <CabinetLooks cabinet={piece} onChange={changeLook} />
      <button type="button" className="quiet" onClick={useForAll}>
        Use for all cabinets in this room
      </button>
      {finish && <FinishForRoom piece={piece} finish={finish} on={on} arranging={arranging} />}
    </LookNote>
  );
}
