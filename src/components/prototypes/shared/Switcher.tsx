import Link from "next/link";
import type { ReactNode } from "react";

import { PROTOTYPES } from "./prototype-list.ts";
import type { PrototypeName } from "./prototype-list.ts";

import styles from "./switcher.module.css";

export function Switcher({ shown }: { shown: PrototypeName }): ReactNode {
  return (
    <nav className={styles["switcher"]} aria-label="Prototypes">
      <span>Prototype</span>
      {PROTOTYPES.map(({ name, title }) => (
        <Link key={name} href={`/prototypes/${name}`} aria-current={name === shown ? "page" : undefined}>
          {title}
        </Link>
      ))}
    </nav>
  );
}
