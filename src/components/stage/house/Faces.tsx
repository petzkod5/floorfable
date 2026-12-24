import { memo, useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import type { Material } from "three";

import type { Face } from "../../../lib/house/faces.ts";
import { facesGeometry } from "./faces-geometry.ts";

type FacesProps = { faces: Face[]; material: Material; castShadow?: boolean; at?: Place };
type Place = [x: number, y: number, z: number];

const IN_PLACE: Place = [0, 0, 0];

export const Faces = memo<FacesProps>(FacesView);

function FacesView({ faces, material, castShadow = true, at = IN_PLACE }: FacesProps): ReactNode {
  const geometry = useMemo(() => facesGeometry(faces), [faces]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    faces.length > 0 && (
      <mesh position={at} geometry={geometry} material={material} castShadow={castShadow} receiveShadow />
    )
  );
}
