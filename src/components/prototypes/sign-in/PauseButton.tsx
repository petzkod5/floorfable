import type { ReactNode } from "react";

import styles from "./pause-button.module.css";

type PauseButtonProps = { isPaused: boolean; onToggle: () => void };

export function PauseButton({ isPaused, onToggle }: PauseButtonProps): ReactNode {
  const label = isPaused ? "Play the animation" : "Pause the animation";
  return (
    <button className={styles["pause"]} type="button" aria-label={label} title={label} onClick={onToggle}>
      <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
        <path d={isPaused ? "M4.5 2.5v11l9-5.5z" : "M4 2.5h2.8v11H4zM9.2 2.5H12v11H9.2z"} />
      </svg>
    </button>
  );
}
