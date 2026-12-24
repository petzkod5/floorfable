import type { ReactNode } from "react";

import { LeafShadow } from "./LeafShadow.tsx";

import styles from "./sunlight.module.css";

const PARTS_OF_DAY = ["evening", "night", "morning", "noon"] as const;
const PANES = ["top left", "top right", "middle left", "middle right", "bottom left", "bottom right"];

export function Sunlight({ isPaused }: { isPaused: boolean }): ReactNode {
  return (
    <div className={styles["wall"]} data-paused={isPaused} aria-hidden="true">
      {PARTS_OF_DAY.map((part) => (
        <div key={part} className={styles["beam"]} data-part={part}>
          <div className={styles["window"]}>
            {PANES.map((pane) => (
              <span key={pane} />
            ))}
          </div>
          <LeafShadow />
        </div>
      ))}
      <div className={styles["plaster"]} />
    </div>
  );
}
