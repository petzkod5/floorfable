import type { ReactNode } from "react";
import type { BufferGeometry } from "three";

import type { FindTarget, PointAt } from "./use-aiming.ts";

type TouchableProps = { geometry: BufferGeometry; pointAt: PointAt; find: FindTarget };

export function Touchable({ geometry, pointAt, find }: TouchableProps): ReactNode {
  const { move, leave, press, release } = pointAt(find);
  return (
    <mesh
      geometry={geometry}
      visible={false}
      dispose={null}
      onPointerMove={move}
      onPointerOut={leave}
      onPointerDown={press}
      onPointerUp={release}
    />
  );
}
