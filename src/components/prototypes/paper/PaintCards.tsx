import type { ReactNode } from "react";

import { PAINT_COLORS } from "../../../lib/paint-colors.ts";
import { Glyph } from "../shared/Glyph.tsx";
import type { Prototype } from "../shared/use-prototype.ts";
import { withVariable } from "../shared/with-variable.ts";

import styles from "./paper.module.css";

export function PaintCards({ prototype }: { prototype: Prototype }): ReactNode {
  const { inHand, take, coats, undo } = prototype;
  return (
    <aside className={styles["cards"]} aria-label="Paint cards">
      {PAINT_COLORS.map(({ name, color }) => {
        const isHeld = inHand?.color === color;
        return (
          <button
            key={color}
            type="button"
            className={styles["card"]}
            style={withVariable("--paint", color)}
            aria-pressed={isHeld}
            onClick={() => take(isHeld ? null : { color })}
          >
            <span>{name}</span>
          </button>
        );
      })}
      <button
        type="button"
        className={styles["undo"]}
        disabled={coats.length === 0}
        aria-label="Undo the last coat"
        title="Undo the last coat"
        onClick={undo}
      >
        <Glyph name="undo" size={16} />
      </button>
    </aside>
  );
}
