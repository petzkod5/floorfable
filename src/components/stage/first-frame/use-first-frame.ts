import { useThree } from "@react-three/fiber";
import type { EffectComposer } from "postprocessing";
import { useContext, useEffect } from "react";

import { prepareShaders } from "./prepare-shaders.ts";
import { ShowHome } from "./show-home.ts";

export function useFirstFrame(composer: EffectComposer | null): void {
  const showHome = useContext(ShowHome);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);

  useEffect(() => {
    if (!composer) {
      return;
    }
    let isCurrent = true;
    async function prepare(shown: EffectComposer): Promise<void> {
      try {
        await prepareShaders({ composer: shown, scene, camera });
      } catch (error) {
        console.warn("The shaders couldn't be prepared, so the first pictures may stutter.", error);
      }
      if (isCurrent) {
        showHome?.();
      }
    }
    void prepare(composer);
    return () => {
      isCurrent = false;
    };
  }, [composer, scene, camera, showHome]);
}
