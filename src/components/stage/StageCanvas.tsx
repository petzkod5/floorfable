import { Canvas } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import { useReducer } from "react";
import type { ReactNode, RefObject } from "react";

import { asWebGpu, createRenderer, whenLost } from "./create-renderer.ts";
import { useRedrawOnResume } from "./use-redraw-on-resume.ts";

type StageCanvasProps = {
  live: RefObject<RootState | null> | null;
  size: number;
  isPaused: boolean;
  children: ReactNode;
};

export function StageCanvas({ live, size, isPaused, children }: StageCanvasProps): ReactNode {
  const [lostCards, countLostCard] = useReducer((count: number) => count + 1, 0);
  useRedrawOnResume(isPaused);
  return (
    <Canvas
      key={lostCards}
      flat
      gl={createRenderer}
      shadows="percentage"
      dpr={[1, 2]}
      frameloop={isPaused ? "never" : "demand"}
      onCreated={(state) => {
        aimFor(state);
        whenLost(asWebGpu(state.gl), countLostCard);
        if (live) {
          live.current = state;
        }
      }}
      camera={{ fov: 40, near: 0.05, far: size * 12 }}
    >
      {children}
    </Canvas>
  );
}

function aimFor({ gl, camera }: RootState): void {
  camera.coordinateSystem = asWebGpu(gl).coordinateSystem;
  camera.updateProjectionMatrix();
}
