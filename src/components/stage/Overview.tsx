import { OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useEffectEvent, useRef } from "react";
import type { ReactNode } from "react";

import { viewpointOn } from "./outlook.ts";
import type { Outlook, Viewpoint } from "./outlook.ts";
import { asPerspective } from "./perspective.ts";
import { useSeenMoves } from "./use-seen-moves.ts";
import { useViewpoint } from "./use-viewpoint.ts";
import type { Controls } from "./use-viewpoint.ts";

type OverviewProps = { outlook: Outlook; size: number; restarts: number };

const FARTHEST_IN_SIZES = 5;

export function Overview({ outlook, size, restarts }: OverviewProps): ReactNode {
  const { camera, size: view, gl } = useThree();
  const controls = useRef<Controls>(null);
  const restartsSeen = useRef(restarts);
  const { start, end } = useSeenMoves(controls);
  const { jumpTo, glideTo, letGo, isUntouched } = useViewpoint(controls, size * FARTHEST_IN_SIZES);

  const findStart = (): Viewpoint | null => {
    const { clientWidth: width = 0, clientHeight: height = 0 } = gl.domElement.parentElement ?? {};
    return width > 0 && height > 0 ? viewpointOn(outlook, asPerspective(camera), { width, height }) : null;
  };
  const fitToFrame = useEffectEvent(() => {
    const viewpoint = isUntouched() ? findStart() : null;
    if (viewpoint) {
      jumpTo(viewpoint);
    }
  });
  const startOver = useEffectEvent(() => {
    const viewpoint = findStart();
    if (viewpoint) {
      glideTo(viewpoint);
    }
  });

  useEffect(() => {
    if (view.width > 0 && view.height > 0) {
      fitToFrame();
    }
  }, [view.width, view.height]);
  useEffect(() => {
    if (restarts !== restartsSeen.current) {
      restartsSeen.current = restarts;
      startOver();
    }
  }, [restarts]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      maxPolarAngle={Math.PI / 2.1}
      minDistance={2}
      onStart={() => {
        letGo();
        start();
      }}
      onEnd={end}
    />
  );
}
