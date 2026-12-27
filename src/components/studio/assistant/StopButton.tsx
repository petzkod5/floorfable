import { useRef } from "react";
import type { ReactNode } from "react";

import { useFocusHeir } from "../../use-focus-heir.ts";

export function StopButton({ onStop }: { onStop: () => void }): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, "#assistant-message");
  return (
    <button ref={button} type="button" className="quiet" onClick={onStop}>
      Stop
    </button>
  );
}
