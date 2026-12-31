import { useState } from "react";
import type { ReactNode } from "react";

import { formatLength, parseLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";

type LengthInputProps = { label: string; value: number; units: Units; onChange: (meters: number) => void };

export function LengthInput({ label, value, units, onChange }: LengthInputProps): ReactNode {
  const [typed, setTyped] = useState<string | null>(null);

  function take(text: string): void {
    setTyped(text);
    const meters = parseLength(text, units);
    if (meters !== null) {
      onChange(meters);
    }
  }

  return (
    <label className="draw-field">
      {label}
      <input
        type="text"
        autoComplete="off"
        aria-invalid={typed !== null && parseLength(typed, units) === null}
        value={typed ?? formatLength(value, units)}
        onChange={({ target }) => take(target.value)}
        onBlur={() => setTyped(null)}
      />
    </label>
  );
}
