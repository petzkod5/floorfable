import type { Missing } from "../../../lib/design/design.ts";
import type { ChosenPiece, Rejected, Settled } from "./choice.ts";
import type { Need } from "./shopping.ts";

export function listMissing(needs: Need[], { standing, everRejected }: Settled): Missing[] {
  return needs.flatMap((need) => {
    const { room, label, count, why } = need;
    const placed = standing.filter(({ chosen }) => isFor(need, chosen)).length;
    const what = placed > 0 ? `${label} (${placed} of ${count})` : label;
    const reason = why ?? reasonFor(everRejected.filter((one) => isFor(need, one)));
    return placed >= count ? [] : [{ room: room.room.name, what, why: reason }];
  });
}

function isFor({ room, offers }: Need, { room: roomId, offer }: ChosenPiece): boolean {
  return room.id === roomId && offers.some(({ id }) => id === offer);
}

function reasonFor([first]: Rejected[]): Missing["why"] {
  if (!first) {
    return "left-out";
  }
  return first.isTooMuch ? "over-budget" : "no-room";
}
