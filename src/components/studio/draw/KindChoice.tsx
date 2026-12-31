import type { ReactNode } from "react";

import { KIND_NAMES } from "../../../lib/draw/kind-names.ts";
import type { RoomKind } from "../../../lib/plan/schema.ts";
import { kindFrom } from "./kind-from.ts";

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
