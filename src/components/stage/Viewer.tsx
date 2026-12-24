import type { ReactNode } from "react";

import { LabelTracker } from "./LabelTracker.tsx";
import type { LiftRef } from "./lift.ts";
import { Overview } from "./Overview.tsx";
import type { RiseRef } from "./rise.ts";
import type { SceneProps } from "./scene-props.ts";
import { FROM_ABOVE, FROM_THE_FRONT } from "./seen-from.ts";
import { Walker } from "./Walker.tsx";

type ViewerProps = { scene: SceneProps; rise: RiseRef; lift: LiftRef };

export function Viewer({ scene, rise, lift }: ViewerProps): ReactNode {
  const { house, shown, size, walking, furniture, held, entry, labels, onReachFloor, onLeaveWalk } = scene;
  if (walking) {
    return (
      <Walker
        house={house}
        floor={shown ?? house.ground}
        destination={scene.destination}
        furniture={furniture}
        held={held}
        entry={entry}
        lift={lift}
        paint={scene.editing?.editor.paint ?? null}
        poses={scene.poses}
        isInWindow={scene.isInWindow}
        onReachFloor={onReachFloor}
        onLeave={onLeaveWalk}
      />
    );
  }
  if (!shown) {
    return <Overview key="whole" extent={house} size={size} seenFrom={FROM_THE_FRONT} />;
  }
  const { width, depth, rooms } = shown.plan;
  return (
    <>
      <Overview key="floor" extent={{ width, depth, height: 0 }} size={size} seenFrom={FROM_ABOVE} />
      <LabelTracker rooms={rooms} labels={labels} rise={rise} />
    </>
  );
}
