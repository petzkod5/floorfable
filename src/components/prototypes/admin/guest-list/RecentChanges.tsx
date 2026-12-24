import { useState } from "react";
import type { ReactNode } from "react";

import { useAdmin } from "../AdminWorld.tsx";
import { describeTime } from "../words.ts";
import styles from "./recent-changes.module.css";

const FEW = 4;

export function RecentChanges(): ReactNode {
  const { world } = useAdmin();
  const [showsAll, setShowsAll] = useState(false);
  const entries = showsAll ? world.log : world.log.slice(0, FEW);
  return (
    <section className={styles["changes"]}>
      <h2>What admins did</h2>
      <ol>
        {entries.map(({ id, at, by, did }) => (
          <li key={id}>
            <time>{describeTime(at)}</time>
            <span>
              <strong>{by}</strong> {did}
            </span>
          </li>
        ))}
      </ol>
      {!showsAll && world.log.length > FEW && (
        <button type="button" className="link" onClick={() => setShowsAll(true)}>
          Show all {world.log.length}
        </button>
      )}
    </section>
  );
}
