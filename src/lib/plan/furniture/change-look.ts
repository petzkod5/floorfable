import type { ArrangedPiece } from "../../arrangement.ts";
import { optionsOf } from "./appliances.ts";
import type { ApplianceLook } from "./appliances.ts";
import type { CabinetLook } from "./cabinets.ts";

export type LookEdit =
  | { kind: "restyle"; ids: string[]; look: CabinetLook }
  | { kind: "refinish"; ids: string[]; look: ApplianceLook };

export function withLook(piece: ArrangedPiece, edit: LookEdit): ArrangedPiece {
  const next = changed(piece, edit);
  return JSON.stringify(next) === JSON.stringify(piece) ? piece : next;
}

function changed(piece: ArrangedPiece, edit: LookEdit): ArrangedPiece {
  if (piece.kind === "cabinet" && edit.kind === "restyle") {
    const { hinge, style } = edit.look;
    return { ...piece, hinge: hinge ?? piece.hinge, style: { ...piece.style, ...style } };
  }
  if (piece.kind === "appliance" && edit.kind === "refinish") {
    const { finish, top, hinge } = edit.look;
    const options = optionsOf(piece.type, { top: top ?? piece.top, hinge: hinge ?? piece.hinge });
    return { ...piece, finish: finish ?? piece.finish, ...options };
  }
  return piece;
}
