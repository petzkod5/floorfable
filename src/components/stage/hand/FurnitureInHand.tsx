import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode, RefObject } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { asSentence, nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { copyOf } from "../../../lib/plan/furniture/new-piece.ts";
import type { Way } from "../../../lib/plan/furniture/turn-by-room.ts";
import type { Arranging } from "../plan/arranging.ts";
import { useHandMouse } from "./use-hand-mouse.ts";
import { useMouseLetGo } from "./use-mouse-let-go.ts";
import { useTurnKeys } from "./use-turn-keys.ts";
import type { WalkHand } from "./walk-hand.ts";
import { WalkHandBar } from "./WalkHandBar.tsx";

type FurnitureInHandProps = {
  hand: WalkHand;
  piece: ArrangedPiece;
  arranging: Arranging;
  view: RefObject<HTMLElement | null>;
  isBusy: boolean;
  directionOfRoom: () => number;
  onOpen: () => void;
};
type Said = { about: string; words: string; count: number };

export function FurnitureInHand(props: FurnitureInHandProps): ReactNode {
  const { hand, piece, arranging, view, isBusy, directionOfRoom, onOpen } = props;
  const { onArrange, onPickUp, onPutAway } = arranging;
  const [said, setSaid] = useState<Said>({ about: "", words: "", count: 0 });
  const whyNot = useSyncExternalStore(hand.subscribe, hand.whyNot);
  const bar = useRef<HTMLDivElement>(null);
  const name = nameOf(piece);
  const chosen = said.about === piece.id ? null : piece.id;

  function say(about: string, words: string): void {
    setSaid({ about, words, count: said.count + 1 });
  }

  function putDown(): void {
    const aimed = hand.now();
    if (aimed && aimed.whyNot !== null) {
      say(piece.id, aimed.whyNot);
    } else if (aimed && onArrange({ kind: "add", piece, ...aimed.place })) {
      hand.putDown();
      const next = copyOf({ ...piece, angle: aimed.place.angle });
      say(next.id, `Put down the ${name}. Another one is in hand.`);
      onPickUp(next);
    }
  }

  const onStep = (way: Way): void => hand.step(way, directionOfRoom());
  useHandMouse(view, !isBusy, { onPutDown: putDown, onStep, onOpen });
  useTurnKeys(!isBusy, { onPutDown: putDown, onStep, onSpin: (way) => hand.spin(way) });
  useMouseLetGo(!isBusy, () => {
    hand.noteEmptied();
    onPutAway();
  });
  useFocusOnceChosen(bar, chosen);

  return (
    <>
      <WalkHandBar
        box={bar}
        name={asSentence(name)}
        whyNot={whyNot}
        isHidden={isBusy}
        onChange={onOpen}
        onPutAway={onPutAway}
      />
      <p className="sr-only" role="status">
        <span key={said.count}>{chosen === null ? said.words : `The ${name} is in hand`}</span>
      </p>
    </>
  );
}

function useFocusOnceChosen(bar: RefObject<HTMLElement | null>, chosen: string | null): void {
  useEffect(() => {
    if (chosen !== null) {
      bar.current?.focus({ preventScroll: true });
    }
  }, [bar, chosen]);
}
