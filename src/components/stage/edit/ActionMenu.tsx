import type { ReactNode } from "react";

import { paintName } from "../../../lib/paint-colors.ts";
import type { PaintColor, PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { ChevronIcon } from "../../Icons.tsx";
import { PAINT } from "./actions.ts";
import { ColorChip } from "./ColorChip.tsx";

type ActionMenuProps = { target: PaintTarget; color: PaintColor; onPaint: () => void };

export function ActionMenu({ target, color, onPaint }: ActionMenuProps): ReactNode {
  const { Icon, label } = PAINT;
  return (
    <div className="action-menu">
      <header>
        <ColorChip color={color} />
        <h2>{target.name}</h2>
        <p>{paintName(color)}</p>
      </header>
      <button type="button" onClick={onPaint} onContextMenu={(event) => event.preventDefault()}>
        <span className="action-icon">
          <Icon />
        </span>
        {label}
        <ChevronIcon />
      </button>
    </div>
  );
}
