import type { ReactNode } from "react";

import { PROTOTYPE_NAMES } from "./prototype-names.ts";
import type { PrototypeName } from "./prototype-names.ts";

import styles from "./switcher.module.css";

type SwitcherProps = { shown: PrototypeName; onShow: (name: PrototypeName) => void };

export function Switcher({ shown, onShow }: SwitcherProps): ReactNode {
  return (
    <nav className={styles["switcher"]} aria-label="Prototypes">
      {PROTOTYPE_NAMES.map((name, index) => (
        <button key={name} type="button" aria-pressed={name === shown} onClick={() => onShow(name)}>
          <kbd>{index + 1}</kbd> {name}
        </button>
      ))}
    </nav>
  );
}
