import { invalidate, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { ReactNode } from "react";

import { useQuality } from "../../quality/use-quality.ts";
import { asWebGpu } from "../create-renderer.ts";
import { KeptModels } from "../store-models/KeptModels.tsx";
import type { ModelLibrary } from "../store-models/model-library.ts";
import { buildForFloorMirror, buildForView } from "./build-shaders.ts";
import type { Compilation } from "./compile-early.ts";
import { nameShaders } from "./name-shaders.ts";
import { SettledWish } from "./settled-wish.ts";

const AFTER_EFFECTS = 2;

type EarlyShadersProps = { walking: boolean; library: ModelLibrary };

export function EarlyShaders({ walking, library }: EarlyShadersProps): ReactNode {
  return (
    <>
      {walking && <ShadersOfHome />}
      <KeptModels library={library} />
    </>
  );
}

function ShadersOfHome(): ReactNode {
  const hasFloorMirror = useQuality() === "high";
  const wish = useMemo(() => new SettledWish(), []);
  const isBuilding = useRef(false);

  async function build(shaders: Omit<Compilation, "target">): Promise<void> {
    isBuilding.current = true;
    try {
      await buildForView(shaders);
      if (hasFloorMirror) {
        await buildForFloorMirror(shaders);
      }
    } catch (error) {
      console.warn("Some shaders couldn't be built early, so the first look around may stutter.", error);
    }
    isBuilding.current = false;
    invalidate();
  }

  useFrame(({ gl, scene, camera }) => {
    if (!isBuilding.current && wish.isNew(`${hasFloorMirror} ${nameShaders(scene)}`)) {
      void build({ renderer: asWebGpu(gl), things: scene, camera });
    }
  }, AFTER_EFFECTS);

  return null;
}
