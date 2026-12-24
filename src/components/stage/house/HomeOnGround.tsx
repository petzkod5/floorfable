import { useMemo } from "react";
import type { ReactNode } from "react";

import { outlinesOf } from "../../../lib/house/shell.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { Ground } from "../Ground.tsx";
import type { LiftRef } from "../lift.ts";
import { Lifted } from "../Lifted.tsx";
import type { MotionRef } from "../motion.ts";
import { FloorReflections } from "../reflections/FloorReflections.tsx";
import type { RiseRef } from "../rise.ts";
import type { SceneProps } from "../scene-props.ts";
import { useSurfaces } from "../use-surfaces.ts";
import { HouseModel } from "./HouseModel.tsx";
import { OneFloor } from "./OneFloor.tsx";

type HomeOnGroundProps = { scene: SceneProps; rise: RiseRef; lift: LiftRef; motion: MotionRef };

const NO_HOLES: Spot[][] = [];

export function HomeOnGround({ scene, rise, lift, motion }: HomeOnGroundProps): ReactNode {
  const { house, shown, size, walking, units, sun, furniture, entry, coats, editing } = scene;
  const surfaces = useSurfaces(house);
  const groundHoles = useMemo(() => outlinesOf(house.ground.holes), [house]);
  const floor = walking ? null : shown;
  return (
    <>
      <Lifted lift={lift}>
        <Ground
          plan={floor?.plan ?? house.ground.plan}
          size={size}
          units={units}
          arrowFacing={sun && !walking ? sun.facing : null}
          holes={floor ? NO_HOLES : groundHoles}
        />
        {floor ? (
          <OneFloor
            house={house}
            level={floor}
            surfaces={surfaces}
            furniture={furniture}
            rise={rise}
            coats={coats}
            editing={editing}
          />
        ) : (
          <HouseModel
            house={house}
            surfaces={surfaces}
            furniture={furniture}
            walking={walking}
            entry={entry}
            rise={rise}
            coats={coats}
            editing={editing}
            paintable={walking ? shown : null}
          />
        )}
      </Lifted>
      <FloorReflections surfaces={surfaces} walking={walking} entry={entry} motion={motion} />
    </>
  );
}
