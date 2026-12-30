import type { AppliancePiece, ArrangedPiece } from "../../arrangement.ts";
import { optionsOf } from "./appliances.ts";
import type { ApplianceLook } from "./appliances.ts";
import type { CabinetLook } from "./cabinets.ts";
import { goesUnderCountertop } from "./countertops.ts";

export type LookEdit =
  | { kind: "restyle"; ids: string[]; look: CabinetLook }
  | { kind: "refinish"; ids: string[]; look: ApplianceLook };

export function takesCabinetStyle(piece: ArrangedPiece | null): boolean {
  return piece?.kind === "cabinet" || (piece?.kind === "appliance" && goesUnderCountertop(piece.type));
}

export function withLook(piece: ArrangedPiece, edit: LookEdit): ArrangedPiece {
  const next = changed(piece, edit);
  return JSON.stringify(next) === JSON.stringify(piece) ? piece : next;
}

function changed(piece: ArrangedPiece, edit: LookEdit): ArrangedPiece {
  if (piece.kind === "cabinet" && edit.kind === "restyle") {
    const { hinge, style } = edit.look;
    return { ...piece, hinge: hinge ?? piece.hinge, style: { ...piece.style, ...style } };
  }
  if (piece.kind === "appliance") {
    const look: ApplianceLook = edit.kind === "refinish" ? edit.look : { countertop: edit.look.style?.countertop };
    return refinished(piece, look);
  }
  return piece;
}

function refinished(piece: AppliancePiece, look: ApplianceLook): AppliancePiece {
  const { finish = piece.finish, top = piece.top, hinge = piece.hinge, countertop = piece.countertop } = look;
  return { ...piece, finish, ...optionsOf(piece.type, { top, hinge, countertop }) };
}
