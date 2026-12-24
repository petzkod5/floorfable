import type { ReactNode } from "react";

import { paintName } from "../../../lib/paint-colors.ts";
import type { PaintColor, PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { ChevronIcon } from "../../Icons.tsx";
import { ACTIONS } from "./actions.ts";
import type { Action } from "./actions.ts";
import { ColorChip } from "./ColorChip.tsx";

type ActionMenuProps = { target: PaintTarget; color: PaintColor; onChoose: (action: Action) => void };

export function ActionMenu({ target, color, onChoose }: ActionMenuProps): ReactNode {
  return (
    <div className="action-menu">
      <header>
        <ColorChip color={color} />
        <h2>{target.name}</h2>
        <p>{paintName(color)}</p>
      </header>
      {ACTIONS.map((action) => (
        <button
          key={action.label}
          type="button"
          onClick={() => onChoose(action)}
          onContextMenu={(event) => event.preventDefault()}
        >
          <span className="action-icon">
            <action.Icon />
          </span>
          {action.label}
          <ChevronIcon />
        </button>
      ))}
    </div>
  );
}
