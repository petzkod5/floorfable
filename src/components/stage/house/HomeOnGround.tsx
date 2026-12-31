import { useMemo } from "react";
import type { ReactNode, RefObject } from "react";
import type { Group } from "three";

import { outlinesOf } from "../../../lib/house/shell.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { Ground } from "../Ground.tsx";
import type { LiftRef } from "../lift.ts";
import { Lifted } from "../Lifted.tsx";
import type { MotionRef } from "../motion.ts";
import { FloorReflections } from "../reflections/FloorReflections.tsx";
import { WallReflections } from "../reflections/WallReflections.tsx";
import { useRelief } from "../relief/use-relief.ts";
import { RISEN } from "../rise.ts";
import type { RiseRef } from "../rise.ts";
import type { SceneProps } from "../scene-props.ts";
import { useSurfaces } from "../use-surfaces.ts";
import { HouseModel } from "./HouseModel.tsx";
import { KeptWhenHidden } from "./KeptWhenHidden.tsx";
import { OneFloor } from "./OneFloor.tsx";

type HomeOnGroundProps = {
  scene: SceneProps;
  rise: RiseRef;
  lift: LiftRef;
  motion: MotionRef;
  home: RefObject<Group | null>;
};

const NO_HOLES: Spot[][] = [];

export function HomeOnGround({ scene, rise, lift, motion, home }: HomeOnGroundProps): ReactNode {
  const { house, shown, size, walking, sun, furniture, pieceMoves, entry, coats, flooring, editing } = scene;
  const surfaces = useSurfaces(house, flooring);
  const relief = useRelief();
  const { holes } = house.ground;
  const groundHoles = useMemo(() => outlinesOf(holes), [holes]);
  const floor = walking ? null : shown;
  return (
    <>
      <Lifted lift={lift}>
        <group ref={home}>
          <Ground
            level={floor ?? house.ground}
            size={size}
            sun={sun}
            holes={floor ? NO_HOLES : groundHoles}
            walking={walking}
            entry={entry}
          />
          {floor && (
            <OneFloor
              house={house}
              level={floor}
              surfaces={surfaces}
              furniture={furniture}
              relief={relief}
              rise={rise}
              coats={coats}
              flooring={flooring}
              editing={editing}
            />
          )}
          <KeptWhenHidden isShown={!floor}>
            <HouseModel
              house={house}
              surfaces={surfaces}
              furniture={furniture}
              relief={relief}
              pieceMoves={pieceMoves}
              walking={walking}
              entry={entry}
              rise={RISEN}
              coats={coats}
              flooring={flooring}
              editing={editing}
              paintable={walking ? shown : null}
            />
          </KeptWhenHidden>
        </group>
      </Lifted>
      <FloorReflections surfaces={surfaces} walking={walking} entry={entry} motion={motion} />
      {walking && (
        <WallReflections level={shown ?? house.ground} sun={sun} floors={surfaces.room} lift={lift} motion={motion} />
      )}
    </>
  );
}
