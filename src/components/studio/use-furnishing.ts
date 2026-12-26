import { useState } from "react";

import type { FurnitureLoading } from "../stage/use-furniture.ts";
import { changeFurnished, useIsFurnished } from "./furniture-choice.ts";

export type Furnishing = {
  isFurnished: boolean;
  changeFurnished: (isFurnished: boolean) => void;
  isMissing: boolean;
  loading: FurnitureLoading;
  onTryAgain: () => void;
};

export function useFurnishing(): Furnishing {
  const isFurnished = useIsFurnished();
  const [attempt, setAttempt] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);
  return {
    isFurnished,
    changeFurnished,
    isMissing: isFurnished && hasFailed,
    loading: { attempt, onAnswer: (hasLoaded) => setHasFailed(!hasLoaded) },
    onTryAgain: () => {
      setHasFailed(false);
      setAttempt(attempt + 1);
    },
  };
}
