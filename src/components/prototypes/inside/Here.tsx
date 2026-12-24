import type { ReactNode } from "react";

import { formatArea } from "../../../lib/plan/units.ts";
import type { Prototype } from "../shared/use-prototype.ts";
import { useRoomHere } from "../shared/use-room-here.ts";

import styles from "./inside.module.css";

export function Here({ prototype }: { prototype: Prototype }): ReactNode {
  const { plan, poses, units, inHand } = prototype;
  const here = useRoomHere(plan.rooms, poses);
  return (
    <div className={styles["here"]}>
      <h2>{here?.name ?? "Outside"}</h2>
      <p>{here && formatArea(here.area, units)}</p>
      <p className={styles["keys"]}>
        <kbd>W A S D</kbd> walk <kbd>Click</kbd> {inHand ? "paint" : "look around"} <kbd>E</kbd>{" "}
        {inHand ? "change paint" : "hold to paint"}
      </p>
    </div>
  );
}
