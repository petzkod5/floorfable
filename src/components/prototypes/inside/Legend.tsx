import type { ReactNode } from "react";

import styles from "./inside.module.css";

export type LegendItem = { key: string; label: string; isOn?: boolean; onPress: () => void };

export function Legend({ items }: { items: LegendItem[] }): ReactNode {
  return (
    <div className={styles["legend"]}>
      {items.map(({ key, label, isOn, onPress }) => (
        <button key={key} type="button" aria-pressed={isOn} onClick={onPress}>
          {label}
          <kbd>{key.toUpperCase()}</kbd>
        </button>
      ))}
    </div>
  );
}
