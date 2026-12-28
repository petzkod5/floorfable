import { useEffect, useEffectEvent, useMemo, useState } from "react";

import { furnishHouse } from "../../lib/house/furnish-house.ts";
import type { House } from "../../lib/house/house.ts";
import type { ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { publicUrl } from "../../lib/public-url.ts";
import { readModels } from "./furniture-models.ts";
import type { FurnitureModels } from "./furniture-models.ts";
import type { ModelLibrary } from "./store-models/model-library.ts";
import type { StoreModels } from "./store-models/store-model.ts";
import { useStoreModels } from "./store-models/use-store-models.ts";

export type FurnitureLoading = { attempt: number; onAnswer: (hasLoaded: boolean) => void };
export type FurnitureState = {
  pieces: ShownPiece[][];
  models: FurnitureModels | null;
  own: StoreModels;
  library: ModelLibrary;
};

const MODELS_URL = publicUrl("/furniture/models.json");
let loading: Promise<FurnitureModels> | null = null;

export function useFurniture(
  { levels, stairs }: House,
  isWanted: boolean,
  { attempt, onAnswer }: FurnitureLoading,
): FurnitureState {
  const pieces = useMemo(() => furnishHouse({ levels, stairs }), [levels, stairs]);
  const [models, setModels] = useState<FurnitureModels | null>(null);
  const [failedAttempt, setFailedAttempt] = useState<number | null>(null);

  const answer = useEffectEvent((hasLoaded: boolean) => onAnswer(hasLoaded));

  useEffect(() => {
    if (!isWanted || models || failedAttempt === attempt) {
      return;
    }
    let isCurrent = true;
    async function load(): Promise<void> {
      const loaded = await loadOrStayEmpty();
      if (isCurrent) {
        setModels(loaded);
        setFailedAttempt(loaded ? null : attempt);
        answer(loaded !== null);
      }
    }
    void load();
    return () => {
      isCurrent = false;
    };
  }, [isWanted, models, attempt, failedAttempt]);

  const storeModels = useStoreModels(pieces, isWanted && models !== null);

  return { pieces, models: isWanted ? models : null, ...storeModels };
}

async function loadOrStayEmpty(): Promise<FurnitureModels | null> {
  loading ??= fetchModels();
  try {
    return await loading;
  } catch (error) {
    loading = null;
    console.warn("Couldn't load the furniture, so the rooms stay empty.", error);
    return null;
  }
}

async function fetchModels(): Promise<FurnitureModels> {
  const response = await fetch(MODELS_URL);
  if (!response.ok) {
    throw new Error(`The furniture file answered ${response.status}.`);
  }
  return readModels(await response.text());
}
