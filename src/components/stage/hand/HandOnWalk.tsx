import type { ReactNode, RefObject } from "react";

import type { SceneProps } from "../scene-props.ts";
import { FurnitureInHand } from "./FurnitureInHand.tsx";
import { PieceInView } from "./PieceInView.tsx";
import { roomDirection } from "./room-direction.ts";
import { useHandWords } from "./use-hand-words.ts";
import { useNoAutoscroll } from "./use-no-autoscroll.ts";

type HandOnWalkProps = { scene: SceneProps; view: RefObject<HTMLElement | null> };

export function HandOnWalk({ scene, view }: HandOnWalkProps): ReactNode {
  const { carrying, editing, shown, poses } = scene;
  const { piece, arranging, furnitureWindow } = carrying;
  const isActing = editing !== null && editing.choice !== null;
  const { spoken, say } = useHandWords(carrying);
  useNoAutoscroll(view);
  return (
    <>
      {piece && arranging && shown && (
        <FurnitureInHand
          carrying={carrying}
          piece={piece}
          chosen={spoken.chosen}
          arranging={arranging}
          view={view}
          isBusy={furnitureWindow.isOpen || isActing}
          directionOfRoom={() => roomDirection(shown, poses)}
          onSay={say}
        />
      )}
      {!piece && arranging && <PieceInView carrying={carrying} arranging={arranging} view={view} isActing={isActing} />}
      <p className="sr-only" role="status">
        <span key={spoken.count}>{spoken.words}</span>
      </p>
    </>
  );
}
