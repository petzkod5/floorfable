import { useRef } from "react";
import type { ReactNode } from "react";

import { useFocusHeir } from "../../use-focus-heir.ts";

type PassingButtonProps = { label: string; isDanger?: boolean; isOff?: boolean; onPress: () => void };

export function PassingButton({ label, isDanger = false, isOff = false, onPress }: PassingButtonProps): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, "#assistant-message");
  return (
    <button
      ref={button}
      type="button"
      className={isDanger ? "danger" : "quiet"}
      aria-disabled={isOff}
      onClick={isOff ? undefined : onPress}
    >
      {label}
    </button>
  );
}
