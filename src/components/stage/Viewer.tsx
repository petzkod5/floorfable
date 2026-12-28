import type { ReactNode } from "react";

import { PieceOutline } from "./hand/PieceOutline.tsx";
import { SeeThroughPiece } from "./hand/SeeThroughPiece.tsx";
import { LabelTracker } from "./LabelTracker.tsx";
import type { LiftRef } from "./lift.ts";
import { outlookOn } from "./outlook.ts";
import { Overview } from "./Overview.tsx";
import type { RiseRef } from "./rise.ts";
import type { SceneProps } from "./scene-props.ts";
import { Walker } from "./Walker.tsx";

type ViewerProps = { scene: SceneProps; rise: RiseRef; lift: LiftRef };

export function Viewer({ scene, rise, lift }: ViewerProps): ReactNode {
  const { carrying } = scene;
  const { house, shown, size, walking, furniture, held, entry, labels, onReachFloor, onLeaveWalk } = scene;
  if (walking) {
    return (
      <>
        {furniture.models && !scene.isInWindow && (
          <SeeThroughPiece
            house={house}
            models={furniture.models}
            own={furniture.own}
            coming={scene.pieceMoves.coming}
            lift={lift}
          />
        )}
        <PieceOutline sight={carrying.sight} base={(shown ?? house.ground).base} lift={lift} />
        <Walker
          house={house}
          floor={shown ?? house.ground}
          destination={scene.destination}
          furniture={furniture}
          held={held}
          entry={entry}
          lift={lift}
          inHand={scene.editing?.editor.paint ?? carrying.piece}
          carrying={carrying}
          turns={scene.turns}
          mark={scene.mark}
          poses={scene.poses}
          isInWindow={scene.isInWindow}
          onReachFloor={onReachFloor}
          onLeave={onLeaveWalk}
        />
      </>
    );
  }
  const key = shown ? "floor" : "whole";
  return (
    <>
      <Overview key={key} outlook={outlookOn(house, shown)} size={size} restarts={scene.restarts} turns={scene.turns} />
      {shown && <LabelTracker rooms={shown.plan.rooms} labels={labels} rise={rise} />}
    </>
  );
}
