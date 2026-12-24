import type { ReactNode } from "react";

import { formatArea } from "../../../lib/plan/units.ts";
import { describeSize } from "../shared/describe-home.ts";
import type { Prototype } from "../shared/use-prototype.ts";
import { describeHeading, usePose, useRoomHere } from "../shared/use-room-here.ts";

import styles from "./live-plan.module.css";

export function Facts({ prototype }: { prototype: Prototype }): ReactNode {
  const { plan, poses, units, sun } = prototype;
  const here = useRoomHere(plan.rooms, poses);
  const { heading } = usePose(poses);
  return (
    <dl className={styles["facts"]}>
      <dt>Standing in</dt>
      <dd>{here?.name ?? "Outside"}</dd>
      <dt>Facing</dt>
      <dd>{describeHeading(heading, sun.facing)}</dd>
      {here && (
        <>
          <dt>Size</dt>
          <dd>{describeSize(here, units)}</dd>
          <dt>Area</dt>
          <dd>{formatArea(here.area, units)}</dd>
        </>
      )}
    </dl>
  );
}
