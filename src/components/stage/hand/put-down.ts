import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { copyOf } from "../../../lib/plan/furniture/new-piece.ts";
import type { Arranging } from "../plan/arranging.ts";
import type { SayOfHand } from "./use-hand-words.ts";
import type { WalkHand } from "./walk-hand.ts";

export function putDown(hand: WalkHand, piece: ArrangedPiece, arranging: Arranging, say: SayOfHand): void {
  const { onArrange, onPutAway } = arranging;
  const name = nameOf(piece, arranging.units);
  const aimed = hand.now();
  if (!aimed) {
    return;
  }
  const edit = hand.editFor(aimed.place);
  if (!edit) {
    say(`The ${name} stays where it was`, null);
    onPutAway();
  } else if (aimed.whyNot !== null) {
    say(aimed.whyNot, piece);
  } else if (onArrange(edit)) {
    hand.putDown();
    carryOn(edit.kind === "add" ? copyOf({ ...piece, angle: aimed.place.angle }) : null);
  }

  function carryOn(next: ArrangedPiece | null): void {
    const words = `Put down the ${name}`;
    if (next) {
      say(`${words}. Another one is in hand.`, next);
      arranging.onPickUp(next);
    } else {
      say(words, null);
      onPutAway();
    }
  }
}
