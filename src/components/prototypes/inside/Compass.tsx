import type { ReactNode } from "react";

import { formatLength } from "../../../lib/plan/units.ts";
import type { Prototype } from "../shared/use-prototype.ts";
import { usePose, useRoomHere } from "../shared/use-room-here.ts";
import { compassMarks, roomMarks, shareOf } from "./bearings.ts";

import styles from "./inside.module.css";

const TICKS = Array.from({ length: 24 }, (_, index) => index * 15);

export function Compass({ prototype }: { prototype: Prototype }): ReactNode {
  const { plan, poses, sun, units, walkInto } = prototype;
  const pose = usePose(poses);
  const here = useRoomHere(plan.rooms, poses);
  const turned = (pose.heading * 180) / Math.PI - sun.facing;
  return (
    <nav className={styles["compass"]} aria-label="Rooms around you">
      <div className={styles["ticks"]} aria-hidden="true">
        {TICKS.map((tick) => {
          const aside = turned + tick - 360 * Math.round((turned + tick) / 360);
          return <i key={tick} hidden={Math.abs(aside) > 78} style={{ left: `${50 + (aside / 78) * 50}%` }} />;
        })}
        {compassMarks(pose, sun.facing).map((mark) => (
          <b key={mark.key} style={{ left: `${shareOf(mark)}%` }}>
            {mark.label}
          </b>
        ))}
      </div>
      {roomMarks(pose, plan.rooms, here).map((mark) => (
        <button
          key={mark.key}
          type="button"
          data-row={mark.row}
          style={{ left: `${shareOf(mark)}%` }}
          onClick={() => {
            if (mark.room) {
              walkInto(mark.room);
            }
          }}
        >
          {mark.label}
          <small>{mark.meters !== null && formatLength(Math.round(mark.meters * 3.28084) / 3.28084, units)}</small>
        </button>
      ))}
    </nav>
  );
}
