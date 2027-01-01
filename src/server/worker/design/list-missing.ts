import type { Missing } from "../../../lib/design/design.ts";
import { itemAt } from "../../../lib/item-at.ts";
import type { Rejected, Settled } from "./choice.ts";
import { shareOut } from "./share-out.ts";
import type { Need } from "./shopping.ts";

export function listMissing(needs: Need[], { standing, everRejected }: Settled): Missing[] {
  const placed = standing.map(({ chosen }) => chosen);
  const short = shareOut(
    placed,
    needs.map((need) => ({ need, places: need.count })),
  ).filter(({ places, pieces }) => pieces.length < places);
  const explained = shareOut(
    everRejected,
    short.map(({ need }) => ({ need, places: 1 })),
  );
  return short.map(({ need: { room, label, count, why }, pieces }, index) => ({
    room: room.room.name,
    what: pieces.length > 0 ? `${label} (${pieces.length} of ${count})` : label,
    why: why ?? reasonFor(itemAt(explained, index).pieces),
  }));
}

function reasonFor([first]: Rejected[]): Missing["why"] {
  if (!first) {
    return "left-out";
  }
  return first.isTooMuch ? "over-budget" : "no-room";
}
