import type { ReactNode } from "react";

import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { DragArea } from "./DragArea.tsx";
import type { Drawing } from "./DragArea.tsx";

import styles from "./live-plan.module.css";

type PieceGripsProps = {
  pieces: ShownPiece[];
  selected: string | null;
  drawing: Drawing;
  onSelect: (id: string) => void;
  onMove: (id: string, at: Spot) => void;
};

const REACH = 0.06;

export function PieceGrips({ pieces, selected, drawing, onSelect, onMove }: PieceGripsProps): ReactNode {
  return pieces.map(({ at, angle, width, depth }, index) => {
    const id = String(index);
    return (
      <DragArea
        key={id}
        drawing={drawing}
        onStart={(spot) => {
          onSelect(id);
          const held = { x: at.x - spot.x, z: at.z - spot.z };
          return (next) => onMove(id, { x: next.x + held.x, z: next.z + held.z });
        }}
      >
        <rect
          className={styles["grip"]}
          data-selected={id === selected}
          transform={`translate(${at.x} ${at.z}) rotate(${(-angle * 180) / Math.PI})`}
          x={-width / 2 - REACH}
          y={-depth / 2 - REACH}
          width={width + REACH * 2}
          height={depth + REACH * 2}
          rx={0.1}
        />
      </DragArea>
    );
  });
}
