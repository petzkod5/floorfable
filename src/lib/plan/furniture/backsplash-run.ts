import type { ArrangedPiece } from "../../arrangement.ts";
import type { Wall } from "../model.ts";
import { asShown, pieceOn } from "./arrange.ts";
import type { FloorToArrange } from "./arrange.ts";
import type { Backsplash } from "./backsplashes.ts";
import { hasCountertop } from "./countertop-rows.ts";
import { countertopRun, interruptsCountertop } from "./countertop-run.ts";
import { countertopOf } from "./countertops.ts";

export type BacksplashRun = { ids: string[]; backsplash: Backsplash | undefined; isOverVanity: boolean };

export function backsplashRun(piece: ArrangedPiece, floor: FloorToArrange, walls: Wall[]): BacksplashRun | null {
  const shown = asShown(piece, floor);
  if (!hasCountertop(shown) && !interruptsCountertop(shown)) {
    return null;
  }
  const ids = countertopRun(piece, floor, walls);
  const along = [piece, ...ids.flatMap((id) => pieceOn(floor, id) ?? [])];
  const backsplash = along
    .map((one) => countertopOf(asShown(one, floor))?.backsplash)
    .find((found) => found !== undefined);
  return ids.length > 0
    ? { ids, backsplash, isOverVanity: along.some((one) => one.kind === "cabinet" && one.type === "vanity") }
    : null;
}
