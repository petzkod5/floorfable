import type { ReactNode } from "react";

import type { RoomKind } from "../../../lib/plan/schema.ts";
import { KIND_NAMES, kindFrom } from "./kind-names.ts";

type KindChoiceProps = { value: RoomKind; onChange: (kind: RoomKind) => void };

export function KindChoice({ value, onChange }: KindChoiceProps): ReactNode {
  return (
    <label className="draw-field">
      Kind
      <select value={value} onChange={({ target }) => onChange(kindFrom(target.value))}>
        {Object.entries(KIND_NAMES).map(([kind, name]) => (
          <option key={kind} value={kind}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
