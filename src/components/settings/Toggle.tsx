import type { ReactNode } from "react";

type ToggleProps = { label: string; isOn: boolean; onToggle: () => void };

export function Toggle({ label, isOn, onToggle }: ToggleProps): ReactNode {
  return (
    <button type="button" role="switch" aria-checked={isOn} className="toggle" onClick={onToggle}>
      {label}
    </button>
  );
}
