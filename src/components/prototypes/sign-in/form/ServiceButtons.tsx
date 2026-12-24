import type { ReactNode } from "react";

import { ServiceMark } from "./ServiceMark.tsx";
import { SERVICES } from "./services.ts";

import styles from "./form.module.css";

const LABELS = {
  list: (name: string) => `Continue with ${name}`,
  row: (name: string) => name,
  icons: () => null,
};

export function ServiceButtons({ layout }: { layout: keyof typeof LABELS }): ReactNode {
  return (
    <div className={styles["services"]} data-layout={layout}>
      {SERVICES.map((name) => (
        <button key={name} type="button" aria-label={`Continue with ${name}`}>
          <ServiceMark name={name} />
          {LABELS[layout](name)}
        </button>
      ))}
    </div>
  );
}
