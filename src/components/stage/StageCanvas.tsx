import { Canvas } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import type { ReactNode, RefObject } from "react";

import { ShowHome } from "./first-frame/show-home.ts";
import { useFrameloop } from "./first-frame/use-frameloop.ts";

type StageCanvasProps = {
  live: RefObject<RootState | null> | null;
  size: number;
  isPaused: boolean;
  children: ReactNode;
};

export function StageCanvas({ live, size, isPaused, children }: StageCanvasProps): ReactNode {
  const { frameloop, showHome } = useFrameloop(isPaused);
  return (
    <Canvas
      flat
      gl={{ antialias: false }}
      shadows="percentage"
      dpr={[1, 2]}
      frameloop={frameloop}
      onCreated={(state) => {
        if (live) {
          live.current = state;
        }
      }}
      camera={{ fov: 40, near: 0.05, far: size * 12 }}
    >
      <ShowHome value={showHome}>{children}</ShowHome>
    </Canvas>
  );
}
