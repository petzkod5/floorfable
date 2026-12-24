import type { ReactNode } from "react";

import type { NewAccounts } from "../world.ts";
import styles from "./doorway.module.css";

const SWING: Record<NewAccounts, number> = { open: 0, invited: 52, closed: 90 };

export function DoorDrawing({ newAccounts, isBarred }: { newAccounts: NewAccounts; isBarred: boolean }): ReactNode {
  return (
    <svg className={styles["drawing"]} viewBox="0 0 240 200" aria-hidden="true">
      <path className={styles["wall"]} d="M0 150H70M178 150H240M20 150V8H220V150" />
      <path className={styles["swing"]} d="M70 42A108 108 0 0 1 178 150" />
      <g className={styles["leaf"]} style={{ rotate: `${isBarred ? 90 : SWING[newAccounts]}deg` }}>
        <path d="M70 150V42" />
      </g>
      {isBarred && <path className={styles["bar"]} d="M50 168H190" />}
    </svg>
  );
}
