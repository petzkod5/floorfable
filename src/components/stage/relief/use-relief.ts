import { invalidate } from "@react-three/fiber";
import { useEffect, useMemo } from "react";

import { useQuality } from "../../quality/use-quality.ts";
import { paintReliefOnce } from "../surface-painter/paint-relief-once.ts";
import { FurnitureRelief } from "./furniture-relief.ts";

export function useRelief(): FurnitureRelief | null {
  const isWanted = useQuality() === "high";
  const relief = useMemo(() => (isWanted ? new FurnitureRelief() : null), [isWanted]);
  useEffect(() => {
    void relief?.paint(paintReliefOnce, invalidate);
    return () => relief?.dispose();
  }, [relief]);
  return relief;
}
