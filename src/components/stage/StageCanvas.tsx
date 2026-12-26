import { Canvas } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import type { ReactNode, RefObject } from "react";

import { CanvasGuard } from "./CanvasGuard.tsx";
import { asWebGpu, createRenderer } from "./create-renderer.ts";
import type { Graphics } from "./graphics.ts";
import { NoView } from "./NoView.tsx";
import { useLostCards } from "./use-lost-cards.ts";
import { useRedrawOnResume } from "./use-redraw-on-resume.ts";
import { whenLost } from "./when-lost.ts";

type StageCanvasProps = {
  graphics: Graphics;
  live: RefObject<RootState | null> | null;
  size: number;
  isPaused: boolean;
  children: ReactNode;
};

export function StageCanvas({ graphics, live, size, isPaused, children }: StageCanvasProps): ReactNode {
  useRedrawOnResume(isPaused);
  const { trouble, onFail, onTryAgain, onOpenPlan } = graphics;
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
          aimFor(state);
          whenLost(state, lostCards.onLost);
          if (live) {
            live.current = state;
          }
        }}
        camera={{ fov: 40, near: 0.05, far: size * 12 }}
      >
        {children}
      </Canvas>
    </CanvasGuard>
  );
}

function aimFor({ gl, camera }: RootState): void {
  camera.coordinateSystem = asWebGpu(gl).coordinateSystem;
  camera.updateProjectionMatrix();
}
