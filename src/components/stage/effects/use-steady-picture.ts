import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";

import { asWebGpu } from "../create-renderer.ts";
import { isSlowMachine } from "../pace-in-use.ts";
import type { LivePicture, Shot } from "./live-picture.ts";
import { QuietRefreshes } from "./quiet-refreshes.ts";
import { SteadyPicture } from "./steady-picture.ts";

const SAMPLES = 16;

type Steadying = { sharpen: (shot: Shot) => void; stop: () => void };

export function useSteadyPicture(live: LivePicture, isHigh: boolean): Steadying {
  const gl = useThree((state) => state.gl);
  const frameloop = useThree((state) => state.frameloop);
  const refreshes = useMemo(() => new QuietRefreshes(), []);
  const picture = useMemo(() => new SteadyPicture(asWebGpu(gl), live), [gl, live]);
  useEffect(() => {
    if (frameloop === "never") {
      refreshes.stop();
    }
  }, [refreshes, frameloop]);
  useEffect(
    () => () => {
      refreshes.stop();
      picture.dispose();
    },
    [refreshes, picture],
  );

  function sharpen(shot: Shot): void {
    if (!isHigh || isSlowMachine()) {
      return;
    }
    refreshes.start(SAMPLES, (sample) => {
      if (sample === 1) {
        picture.startFromLastFrame();
      }
      picture.add(shot, sample);
    });
  }

  return { sharpen, stop: () => refreshes.stop() };
}
