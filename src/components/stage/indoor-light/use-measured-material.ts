import { useEffect, useMemo } from "react";

import { MeasuredMaterial } from "./measured-material.ts";

type Look = { color?: string; roughness: number; vertexColors?: boolean };

export function useMeasuredMaterial({ color = "#ffffff", roughness, vertexColors = false }: Look): MeasuredMaterial {
  const material = useMemo(() => {
    const made = new MeasuredMaterial();
    made.setValues({ color, roughness, vertexColors });
    return made;
  }, [color, roughness, vertexColors]);
  useEffect(() => () => material.dispose(), [material]);
  return material;
}
