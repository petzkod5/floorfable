import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { BufferAttribute, Color, ShapeGeometry } from "three";
import type { BufferGeometry, Group, Material } from "three";

import type { Spot } from "../../lib/plan/geometry.ts";
import type { Room } from "../../lib/plan/model.ts";
import { ceilingOf } from "../../lib/plan/paint/ceilings.ts";
import { onStorey } from "../../lib/plan/paint/coats.ts";
import type { Coat } from "../../lib/plan/paint/coats.ts";
import { WALL_HEIGHT } from "../../lib/plan/walls.ts";
import { withKeys } from "../../lib/with-keys.ts";
import { mixPaint } from "./edit/preview.ts";
import { Touchable } from "./edit/Touchable.tsx";
import type { Aiming } from "./edit/use-aiming.ts";
import type { EntryRef } from "./entry.ts";
import type { Triple } from "./indoor-light/chart.ts";
import { allTriangles, patchOver, setPatches } from "./indoor-light/patches.ts";
import { CEILINGS } from "./photo/scene-parts.ts";
import { useRoomShape } from "./use-room-shape.ts";

type CeilingProps = { storey: number; holes: Spot[][]; material: Material; coats: Coat[]; aiming: Aiming };
type CeilingsProps = CeilingProps & { rooms: Room[]; walking: boolean; entry: EntryRef; children: ReactNode };

const DOWNWARDS: Triple = [0, 0, 1];

export function Ceilings(props: CeilingsProps): ReactNode {
  const { rooms, walking, entry, children, storey, holes, material, coats, aiming } = props;
  const all = useRef<Group>(null);
  const indoorRooms = rooms.filter(({ kind }) => kind !== "outdoor");
  useFrame(() => {
    if (all.current) {
      all.current.visible = !entry.current.climbing;
    }
  });
  return (
    <group ref={all} name={walking ? CEILINGS : ""}>
      {children}
      {withKeys(indoorRooms, ({ name }) => name).map(({ key, item: room }) => (
        <Ceiling
          key={key}
          room={room}
          storey={storey}
          holes={holes}
          material={material}
          coats={coats}
          aiming={aiming}
        />
      ))}
    </group>
  );
}

function Ceiling({ room, storey, holes, material, coats, aiming }: CeilingProps & { room: Room }): ReactNode {
  const { preview, pointAt } = aiming;
  const shape = useRoomShape(room.corners, holes);
  const geometry = useMemo(() => {
    const flat = new ShapeGeometry(shape);
    return setPatches(flat, [patchOver(DOWNWARDS, allTriangles(flat))]);
  }, [shape]);
  const target = useMemo(() => onStorey(ceilingOf(room), storey), [room, storey]);
  const color = mixPaint(target.at, coats, preview).getHex();

  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    paintAllOver(geometry, new Color(color));
    invalidate();
  }, [geometry, color]);

  return (
    <mesh rotation-x={Math.PI / 2} position-y={WALL_HEIGHT} geometry={geometry} material={material}>
      {pointAt && <Touchable geometry={geometry} pointAt={pointAt} find={() => target} />}
    </mesh>
  );
}

function paintAllOver(geometry: BufferGeometry, { r: red, g: green, b: blue }: Color): void {
  const corners = geometry.getAttribute("position").count;
  const colors = Array.from({ length: corners }, () => [red, green, blue]).flat();
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
}
