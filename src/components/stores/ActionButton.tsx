import { useRef } from "react";
import type { ReactNode } from "react";

import { useFocusHeir } from "../use-focus-heir.ts";

export function ActionButton({ label, heir, onUse }: { label: string; heir: string; onUse: () => void }): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, heir);
  return (
    <button ref={button} type="button" className="quiet" onClick={onUse}>
      {label}
    </button>
  );
}
