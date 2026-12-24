import { useEffect, useState } from "react";

import type { House } from "../../lib/house/house.ts";
import type { ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { readModels } from "./furniture-models.ts";
import type { FurnitureModels } from "./furniture-models.ts";
import { usePieces } from "./use-pieces.ts";

export type FurnitureState = { pieces: ShownPiece[][]; models: FurnitureModels | null; isPlaced: boolean };

const NOT_YET: ShownPiece[][] = [];
const MODELS_URL = "/furniture/models.json";
let loading: Promise<FurnitureModels> | null = null;

export function useFurniture(house: House, isWanted: boolean): FurnitureState {
  const pieces = usePieces(house);
  const models = useModels(isWanted);
  return pieces ? { pieces, models, isPlaced: true } : { pieces: NOT_YET, models: null, isPlaced: false };
}

function useModels(isWanted: boolean): FurnitureModels | null {
  const [models, setModels] = useState<FurnitureModels | null>(null);

  useEffect(() => {
    if (!isWanted || models) {
      return;
    }
    let isCurrent = true;
    async function load(): Promise<void> {
      const loaded = await loadOrStayEmpty();
      if (isCurrent) {
        setModels(loaded);
      }
    }
    void load();
    return () => {
      isCurrent = false;
    };
  }, [isWanted, models]);

  return isWanted ? models : null;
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
