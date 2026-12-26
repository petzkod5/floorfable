import type { ReactNode } from "react";

type ToggleProps = { label: string; isOn: boolean; whyOffId?: string | undefined; onToggle: () => void };

export function Toggle({ label, isOn, whyOffId, onToggle }: ToggleProps): ReactNode {
  return (
    <button
      type="button"
      role="switch"
      className="toggle"
      aria-checked={isOn}
      aria-disabled={whyOffId !== undefined}
      aria-describedby={whyOffId}
      onClick={whyOffId === undefined ? onToggle : undefined}
    >
      {label}
    </button>
  );
}
