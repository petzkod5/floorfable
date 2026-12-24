import { useState } from "react";
import type { ReactNode } from "react";

import { BeforeWalk } from "./BeforeWalk.tsx";
import { LabelTracker } from "./LabelTracker.tsx";
import type { LiftRef } from "./lift.ts";
import { Overview } from "./Overview.tsx";
import type { RiseRef } from "./rise.ts";
import type { SceneProps } from "./scene-props.ts";
import { FROM_ABOVE, FROM_THE_FRONT } from "./seen-from.ts";
import { Walker } from "./Walker.tsx";

type ViewerProps = { scene: SceneProps; rise: RiseRef; lift: LiftRef };

export function Viewer({ scene, rise, lift }: ViewerProps): ReactNode {
  const { house, shown, size, walking, labels } = scene;
  if (walking) {
    return <Walk scene={scene} lift={lift} />;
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

function Walk({ scene, lift }: Pick<ViewerProps, "scene" | "lift">): ReactNode {
  const { house, shown, furniture, held, entry, onReachFloor, onLeaveWalk } = scene;
  const [hasBegun, setHasBegun] = useState(furniture.isPlaced);
  if (!hasBegun && furniture.isPlaced) {
    setHasBegun(true);
  }
  if (!hasBegun) {
    return <BeforeWalk held={held} entry={entry} onLeave={onLeaveWalk} />;
  }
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
      onReachFloor={onReachFloor}
      onLeave={onLeaveWalk}
    />
  );
}
