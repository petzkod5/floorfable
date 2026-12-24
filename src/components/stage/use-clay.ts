import { useEffect, useMemo } from "react";
import { DoubleSide, MeshStandardMaterial } from "three";

export function useClay(color: string | null): MeshStandardMaterial | null {
  const clay = useMemo(
    () => (color === null ? null : new MeshStandardMaterial({ color, roughness: 1, side: DoubleSide })),
    [color],
  );
  useEffect(() => () => clay?.dispose(), [clay]);
  return clay;
}
