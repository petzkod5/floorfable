import { useThree } from "@react-three/fiber";
import { useEffect, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

import { useQuality } from "../../quality/use-quality.ts";
import { asWebGpu } from "../create-renderer.ts";
import type { ModelLibrary } from "./model-library.ts";
import { prepareModel } from "./prepare-model.ts";
import { releaseFromCard } from "./store-model.ts";
import type { StoreModel } from "./store-model.ts";

export function KeptModels({ library }: { library: ModelLibrary }): ReactNode {
  const hasFloorMirror = useQuality() === "high";
  const get = useThree((state) => state.get);
  const models = useSyncExternalStore(library.subscribe, library.get);

  useEffect(
    () =>
      library.prepareWith(async (model) => {
        const { gl, scene, camera } = get();
        await prepareModel(model, { renderer: asWebGpu(gl), scene, camera, hasFloorMirror });
      }),
    [library, get, hasFloorMirror],
  );

  return [...models].map(([product, model]) => <KeptModel key={product} model={model} />);
}

function KeptModel({ model }: { model: StoreModel }): ReactNode {
  useEffect(() => () => releaseFromCard(model), [model]);
  return null;
}
