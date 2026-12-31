import { useEffect, useRef, useSyncExternalStore } from "react";
import type { ReactNode, RefObject } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { asSentence, nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { isHanging } from "../../../lib/plan/furniture/hanging.ts";
import type { Way } from "../../../lib/plan/furniture/turn-by-room.ts";
import type { Arranging } from "../plan/arranging.ts";
import type { Carrying } from "./carrying.ts";
import { changePiece } from "./change-piece.ts";
import { putDown } from "./put-down.ts";
import { useDeleteKey } from "./use-delete-key.ts";
import { useHandMouse } from "./use-hand-mouse.ts";
import type { SayOfHand } from "./use-hand-words.ts";
import { useMouseLetGo } from "./use-mouse-let-go.ts";
import { useTurnKeys } from "./use-turn-keys.ts";
import { WalkHandBar } from "./WalkHandBar.tsx";

type FurnitureInHandProps = {
  carrying: Carrying;
  piece: ArrangedPiece;
  chosen: string | null;
  arranging: Arranging;
  view: RefObject<HTMLElement | null>;
  isBusy: boolean;
  directionOfRoom: () => number;
  onSay: SayOfHand;
};

export function FurnitureInHand(props: FurnitureInHandProps): ReactNode {
  const { carrying, piece, chosen, arranging, view, isBusy, directionOfRoom, onSay } = props;
  const { hand, lifted, furnitureWindow } = carrying;
  const { onPutAway } = arranging;
  const onChange = lifted ? null : furnitureWindow.onOpen;
  const whyNot = useSyncExternalStore(hand.subscribe, hand.whyNot);
  const bar = useRef<HTMLDivElement>(null);

  function remove(): void {
    hand.remove();
    onSay("", null);
    onPutAway();
    changePiece("remove", piece, arranging);
  }

  const onPutDown = (): void => putDown(hand, piece, arranging, onSay);
  const onStep = (way: Way): void => hand.step(way, directionOfRoom());
  useHandMouse(view, !isBusy, { onPutDown, onStep, onRightClick: onChange ?? onPutAway });
  useTurnKeys(!isBusy, { onPutDown, onStep, onSpin: (way) => hand.spin(way) });
  useDeleteKey(!isBusy && lifted !== null, remove);
  useMouseLetGo(!isBusy, () => {
    hand.noteEmptied();
    onPutAway();
  });
  useFocusOnceChosen(bar, chosen);

  return (
    <WalkHandBar
      box={bar}
      name={asSentence(nameOf(piece, arranging.units))}
      whyNot={whyNot}
      isHidden={isBusy}
      canTurn={!isHanging(piece)}
      onChange={onChange}
      onPutAway={onPutAway}
    />
  );
}

function useFocusOnceChosen(bar: RefObject<HTMLElement | null>, chosen: string | null): void {
  useEffect(() => {
    if (chosen !== null) {
      bar.current?.focus({ preventScroll: true });
    }
  }, [bar, chosen]);
}
