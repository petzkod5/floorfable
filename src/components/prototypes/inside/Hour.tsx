import type { ReactNode } from "react";

import { formatClock } from "../../sun/day-format.ts";
import { TimeSlider } from "../shared/TimeSlider.tsx";
import type { Prototype } from "../shared/use-prototype.ts";

import styles from "./inside.module.css";

export function Hour({ prototype }: { prototype: Prototype }): ReactNode {
  return (
    <div className={styles["hour"]}>
      <output>{formatClock(prototype.sun.minutes)}</output>
      <TimeSlider prototype={prototype} />
    </div>
  );
}
