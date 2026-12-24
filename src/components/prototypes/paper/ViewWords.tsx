import type { ReactNode } from "react";

import styles from "./paper.module.css";

export type PaperView = "model" | "plan" | "walk";

const VIEWS: { view: PaperView; word: string; key: string }[] = [
  { view: "model", word: "Model", key: "1" },
  { view: "plan", word: "Plan", key: "2" },
  { view: "walk", word: "Walk in", key: "3" },
];

export function ViewWords({ view, onChange }: { view: PaperView; onChange: (view: PaperView) => void }): ReactNode {
  return (
    <div className={styles["views"]} role="group" aria-label="View">
      {VIEWS.map(({ view: option, word, key }) => (
        <button
          key={option}
          type="button"
          title={`${word} (${key})`}
          aria-pressed={option === view}
          onClick={() => onChange(option)}
        >
          {word}
        </button>
      ))}
    </div>
  );
}
