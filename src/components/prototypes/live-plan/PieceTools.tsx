import type { ReactNode } from "react";

import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { Glyph } from "../shared/Glyph.tsx";

import styles from "./live-plan.module.css";

type PieceToolsProps = { piece: ShownPiece; onTurn: () => void; onRemove: () => void };

export function PieceTools({ piece, onTurn, onRemove }: PieceToolsProps): ReactNode {
  const name = piece.type.replaceAll("-", " ");
  return (
    <div className={styles["piece-tools"]}>
      <strong>{name.charAt(0).toUpperCase() + name.slice(1)}</strong>
      <button type="button" onClick={onTurn}>
        <Glyph name="turn" size={16} /> Turn
      </button>
      <button type="button" onClick={onRemove}>
        <Glyph name="bin" size={16} /> Remove
      </button>
    </div>
  );
}
