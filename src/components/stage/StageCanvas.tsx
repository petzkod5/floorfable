import { Canvas } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import type { ReactNode, RefObject } from "react";

import { ArrivalWatch } from "./ArrivalWatch.tsx";
import { CanvasGuard } from "./CanvasGuard.tsx";
import { leaveOutClockWarning } from "./clock-warning.ts";
import { asWebGpu, createRenderer } from "./create-renderer.ts";
import type { Graphics } from "./graphics.ts";
import { Horizon } from "./Horizon.tsx";
import { NoView } from "./NoView.tsx";
import { outlookOn, takeViewpoint, viewpointOn } from "./outlook.ts";
import { asPerspective } from "./perspective.ts";
import type { SceneProps } from "./scene-props.ts";
import { useLostCards } from "./use-lost-cards.ts";
import { useRedrawOnResume } from "./use-redraw-on-resume.ts";
import { whenLost } from "./when-lost.ts";

leaveOutClockWarning();

type StageCanvasProps = {
  graphics: Graphics;
  live: RefObject<RootState | null> | null;
  scene: SceneProps;
  isPaused: boolean;
  children: ReactNode;
};

export function StageCanvas({ graphics, live, scene, isPaused, children }: StageCanvasProps): ReactNode {
  useRedrawOnResume(isPaused);
  const { trouble, onShow, onFail, onTryAgain, onOpenPlan } = graphics;
  const lostCards = useLostCards(onFail);
  if (trouble) {
    return <NoView trouble={trouble} onTryAgain={onTryAgain} onOpenPlan={onOpenPlan} />;
  }
  return (
    <CanvasGuard onFail={onFail}>
      <Canvas
        key={lostCards.count}
        flat
        gl={createRenderer}
        shadows="percentage"
        dpr={[1, 2]}
        frameloop={isPaused ? "never" : "demand"}
        onCreated={(state) => {
          aimFor(state, scene);
          whenLost(state, lostCards.onLost);
          if (live) {
            live.current = state;
          }
        }}
        camera={{ fov: 40, near: 0.05 }}
      >
        <Horizon size={scene.size} />
        {children}
        <ArrivalWatch onShow={onShow} />
      </Canvas>
    </CanvasGuard>
  );
}

function aimFor({ gl, camera, size }: RootState, { house, shown }: SceneProps): void {
  camera.coordinateSystem = asWebGpu(gl).coordinateSystem;
  camera.updateProjectionMatrix();
  const perspective = asPerspective(camera);
  takeViewpoint(perspective, viewpointOn(outlookOn(house, shown), perspective, size));
}
