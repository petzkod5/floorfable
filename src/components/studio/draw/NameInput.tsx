import { useState } from "react";
import type { ReactNode } from "react";

type NameInputProps = { label: string; value: string; longest: number; onRename: (name: string) => void };

export function NameInput({ label, value, longest, onRename }: NameInputProps): ReactNode {
  const [typed, setTyped] = useState<string | null>(null);

  function finish(): void {
    const name = typed?.trim() ?? "";
    setTyped(null);
    if (name !== "" && name !== value) {
      onRename(name);
    }
  }

  return (
    <label className="draw-field">
      {label}
      <input
        type="text"
        autoComplete="off"
        maxLength={longest}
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
