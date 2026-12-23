import type { ReactNode } from "react";

import { FIRST_PAINT, PAINT_COLORS } from "../../lib/paint-colors.ts";
import type { PaintColor } from "../../lib/plan/paint/coats.ts";

type PaintTrayProps = {
  color: PaintColor;
  canUndo: boolean;
  onPick: (color: PaintColor) => void;
  onUndo: () => void;
};

export function PaintTray({ color, canUndo, onPick, onUndo }: PaintTrayProps): ReactNode {
  return (
    <div className="paint-tray" role="group" aria-label="Paint">
      <p className="paint-in-hand">{nameOf(color)}</p>
      <div className="paint-colors">
        {PAINT_COLORS.map((paint) => (
          <button
            key={paint.name}
            type="button"
            className="paint-color"
            style={{ background: paint.color }}
            title={paint.name}
            aria-label={paint.name}
            aria-pressed={paint.color === color}
            onClick={() => onPick(paint.color)}
          />
        ))}
        <button
          type="button"
          className="paint-color bare"
          title="Remove paint"
          aria-label="Remove paint"
          aria-pressed={color === null}
          onClick={() => onPick(null)}
        />
      </div>
      <label className="paint-mix">
        <span>Mix your own</span>
        <input type="color" value={color ?? FIRST_PAINT} onChange={(event) => onPick(event.target.value)} />
      </label>
      <button type="button" className="paint-undo" disabled={!canUndo} onClick={onUndo}>
        Undo
      </button>
    </div>
  );
}

function nameOf(color: PaintColor): string {
  if (color === null) {
    return "Remove paint";
  }
  return PAINT_COLORS.find((paint) => paint.color === color)?.name ?? "Your own mix";
}
