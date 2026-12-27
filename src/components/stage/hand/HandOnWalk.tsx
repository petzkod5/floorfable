import type { ReactNode, RefObject } from "react";

import type { SceneProps } from "../scene-props.ts";
import { FurnitureInHand } from "./FurnitureInHand.tsx";
import { roomDirection } from "./room-direction.ts";

type HandOnWalkProps = { scene: SceneProps; view: RefObject<HTMLElement | null> };

export function HandOnWalk({ scene, view }: HandOnWalkProps): ReactNode {
  const { carrying, editing, shown, poses } = scene;
  const { hand, piece, arranging, furnitureWindow } = carrying;
  const { isOpen, onOpen } = furnitureWindow;
  const isActing = editing !== null && editing.choice !== null;
  return (
    piece &&
    arranging &&
    shown && (
      <FurnitureInHand
        hand={hand}
        piece={piece}
        arranging={arranging}
        view={view}
        isBusy={isOpen || isActing}
        directionOfRoom={() => roomDirection(shown, poses)}
        onOpen={onOpen}
      />
    )
  );
}
