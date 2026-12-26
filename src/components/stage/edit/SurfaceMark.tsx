import { useMemo } from "react";
import type { ReactNode } from "react";
import { BoxGeometry, MeshBasicMaterial, Quaternion, Vector3 } from "three";
import type { Material } from "three";

import type { Edge } from "../../../lib/plan/paint/surface-edges.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { MARKS_LAST } from "../draw-order.ts";
import type { LiftRef } from "../lift.ts";
import { Lifted } from "../Lifted.tsx";
import { CUT_EDGE, HIGHLIGHT } from "../stage-colors.ts";
import type { Mark } from "./use-mark.ts";

const FROM_ABOVE = 0.07;
const ON_A_WALK = 0.02;
const RIM = 2.2;
const ALONG = new Vector3(1, 0, 0);
const BOX = new BoxGeometry();
const DARK = seenThrough(CUT_EDGE);
const BRIGHT = seenThrough(HIGHLIGHT);

type SurfaceMarkProps = { mark: Mark; walking: boolean; lift: LiftRef };

export function SurfaceMark({ mark, walking, lift }: SurfaceMarkProps): ReactNode {
  const width = walking ? ON_A_WALK : FROM_ABOVE;
  return (
    <Lifted lift={lift}>
      {withKeys(mark.edges, describeEdge).map(({ key, item: edge }) => (
        <group key={key}>
          <Beam edge={edge} width={width * RIM} material={DARK} order={MARKS_LAST} />
          <Beam edge={edge} width={width} material={BRIGHT} order={MARKS_LAST + 1} />
        </group>
      ))}
    </Lifted>
  );
}

type BeamProps = { edge: Edge; width: number; material: Material; order: number };

function Beam({ edge, width, material, order }: BeamProps): ReactNode {
  const { middle, turn, length } = useMemo(() => {
    const start = new Vector3(edge.start.x, edge.start.y, edge.start.z);
    const end = new Vector3(edge.end.x, edge.end.y, edge.end.z);
    return {
      middle: start.clone().lerp(end, 0.5),
      turn: new Quaternion().setFromUnitVectors(ALONG, end.clone().sub(start).normalize()),
      length: start.distanceTo(end),
    };
  }, [edge]);
  return (
    <mesh
      position={middle}
      quaternion={turn}
      scale={[length + width, width, width]}
      geometry={BOX}
      material={material}
      renderOrder={order}
    />
  );
}

function seenThrough(color: string): Material {
  return new MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false });
}

function describeEdge({ start, end }: Edge): string {
  return [start, end].map(({ x, y, z }) => `${x},${y},${z}`).join(" ");
}
