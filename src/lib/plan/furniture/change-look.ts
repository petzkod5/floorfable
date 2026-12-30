import type { AppliancePiece, ArrangedPiece, CabinetPiece } from "../../arrangement.ts";
import { optionsOf } from "./appliances.ts";
import type { Appliance, ApplianceFinish, ApplianceLook } from "./appliances.ts";
import { builtInsOf } from "./built-ins.ts";
import type { Cabinet, CabinetLook, CabinetStyle, Countertop } from "./cabinets.ts";
import {
  canHaveCountertop,
  countertopOver,
  goesUnderCountertop,
  withBacksplash,
  withNeededCountertop,
} from "./countertops.ts";
import { restyledShower } from "./showers.ts";
import type { ShowerLook } from "./showers.ts";

export type LookEdit =
  | { kind: "restyle"; ids: string[]; look: CabinetLook }
  | { kind: "refinish"; ids: string[]; look: ApplianceLook }
  | { kind: "restyle-shower"; ids: string[]; look: ShowerLook };
type KitchenEdit = Exclude<LookEdit, { kind: "restyle-shower" }>;

export function takesCabinetStyle(piece: ArrangedPiece | null): boolean {
  return piece?.kind === "cabinet" || (piece?.kind === "appliance" && goesUnderCountertop(piece.type));
}

export function lookToShare(cabinet: Pick<Cabinet, "type" | "style">): CabinetLook {
  const style = styleToShare(cabinet);
  return style.countertop ? { style, backsplash: style.countertop.backsplash ?? null } : { style };
}

function styleToShare({ type, style }: Pick<Cabinet, "type" | "style">): Partial<CabinetStyle> {
  if (type === "medicine") {
    return { color: style.color };
  }
  const { countertop, ...fronts } = style;
  return canHaveCountertop(type) ? { ...fronts, countertop } : fronts;
}

export function finishOf(piece: ArrangedPiece | null): ApplianceFinish | null {
  if (piece?.kind === "cabinet") {
    return builtInsOf(piece).finish ?? null;
  }
  return piece?.kind === "appliance" ? piece.finish : null;
}

export function withLook(piece: ArrangedPiece, edit: LookEdit): ArrangedPiece {
  const next = edit.kind === "restyle-shower" ? withShowerLook(piece, edit.look) : changed(piece, edit);
  return JSON.stringify(next) === JSON.stringify(piece) ? piece : next;
}

function withShowerLook(piece: ArrangedPiece, look: ShowerLook): ArrangedPiece {
  return piece.kind === "fitted-shower" ? restyledShower(piece, look) : piece;
}

function changed(piece: ArrangedPiece, edit: KitchenEdit): ArrangedPiece {
  if (piece.kind === "cabinet") {
    return restyled(piece, edit.kind === "restyle" ? edit.look : { finish: edit.look.finish });
  }
  if (piece.kind === "appliance") {
    const look: ApplianceLook =
      edit.kind === "refinish"
        ? edit.look
        : { countertop: edit.look.style?.countertop, backsplash: edit.look.backsplash };
    return refinished(piece, look);
  }
  return piece;
}

function restyled({ ovens, cooktop, finish, vanity, ...piece }: CabinetPiece, look: CabinetLook): CabinetPiece {
  const wantedStyle = withNeededCountertop(piece.type, restyledFor(piece, look.style), piece.style.countertop);
  const countertop = withBacksplash(wantedStyle.countertop, look.backsplash, piece.style.countertop);
  const style = { ...wantedStyle, countertop };
  const next = { ...piece, hinge: look.hinge ?? piece.hinge, style };
  const wanted = {
    ovens: look.ovens ?? ovens,
    cooktop: look.cooktop === undefined ? cooktop : look.cooktop,
    finish: look.finish ?? finish,
    vanity: { ...vanity, ...look.vanity },
  };
  return { ...next, ...builtInsOf({ ...next, ...wanted }) };
}

function restyledFor({ type, style }: CabinetPiece, wanted: Partial<CabinetStyle> = {}): CabinetStyle {
  return type === "medicine" ? { ...style, color: wanted.color ?? style.color } : { ...style, ...wanted };
}

function refinished(piece: AppliancePiece, look: ApplianceLook): AppliancePiece {
  const { finish = piece.finish, top = piece.top, hinge = piece.hinge } = look;
  return { ...piece, finish, ...optionsOf(piece.type, { top, hinge, countertop: countertopAfter(piece, look) }) };
}

export function countertopAfter(
  before: Pick<Appliance, "type" | "countertop">,
  { countertop, backsplash }: ApplianceLook,
): Countertop | null | undefined {
  if (countertop === undefined && backsplash === undefined) {
    return before.countertop;
  }
  return withBacksplash(countertop === undefined ? countertopOver(before) : countertop, backsplash, before.countertop);
}
