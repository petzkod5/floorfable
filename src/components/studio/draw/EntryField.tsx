import { useState } from "react";
import type { ReactNode } from "react";

type EntryFieldProps = {
  label: string;
  value: string;
  isValid: (text: string) => boolean;
  onEnter: (text: string) => void;
};

export function EntryField({ label, value, isValid, onEnter }: EntryFieldProps): ReactNode {
  const [typed, setTyped] = useState<string | null>(null);

  function finish(): void {
    setTyped(null);
    if (typed !== null && typed !== value && isValid(typed)) {
      onEnter(typed);
    }
  }

  return (
    <label className="draw-field">
      {label}
      <input
        type="text"
        autoComplete="off"
        aria-invalid={typed !== null && !isValid(typed)}
        value={typed ?? value}
        onChange={({ target }) => setTyped(target.value)}
        onBlur={finish}
        onKeyDown={({ key }) => {
          if (key === "Enter") {
            finish();
          }
        }}
      />
    </label>
  );
}
