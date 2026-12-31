import type { ArrangedPiece, FittedShowerPiece } from "../arrangement.ts";
import { benchesFor } from "../plan/furniture/shower-benches.ts";
import { describeBenches, entrancesOf } from "../plan/furniture/showers.ts";
import type { ShowerLook } from "../plan/furniture/showers.ts";
import { isTubEntrance } from "../plan/furniture/tubs.ts";

const TOO_NARROW = "A sliding door or an open entrance needs a shower that is at least 48 inches wide.";
const OTHER_BASE = "A shower can't take the glass of a bathtub, or the other way round. Use swap-furniture instead.";
const NO_ROOM_FOR_BENCH = `There's no room for that bench. ${describeBenches()}`;
const NO_BENCH_IN_TUB = "A bathtub with a shower head can't have a bench.";

export function whyNotRestyled(piece: ArrangedPiece | null, look: ShowerLook): string | null {
  return piece?.kind === "fitted-shower" ? (whyNoEntrance(piece, look) ?? whyNoBench(piece, look)) : null;
}

function whyNoEntrance(piece: FittedShowerPiece, { entrance }: ShowerLook): string | null {
  if (entrance === undefined || entrancesOf(piece).includes(entrance)) {
    return null;
  }
  return isTubEntrance(entrance) === isTubEntrance(piece.entrance) ? TOO_NARROW : OTHER_BASE;
}

function whyNoBench({ size, entrance }: FittedShowerPiece, { bench }: ShowerLook): string | null {
  if (!bench) {
    return null;
  }
  if (isTubEntrance(entrance)) {
    return NO_BENCH_IN_TUB;
  }
  return benchesFor(size).includes(bench.kind) ? null : NO_ROOM_FOR_BENCH;
}
