"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { StageLook } from "../../stage/stage-look.ts";
import { Glyph } from "../shared/Glyph.tsx";
import { PrototypeFrame } from "../shared/PrototypeFrame.tsx";
import { EVEN_INSET, shotOfHome } from "../shared/shots.ts";
import { usePrototype } from "../shared/use-prototype.ts";
import { useShortcuts } from "../shared/use-shortcuts.ts";
import { Facts } from "./Facts.tsx";
import { PieceTools } from "./PieceTools.tsx";
import { PlanBoard } from "./PlanBoard.tsx";
import { Tools } from "./Tools.tsx";
import { useSelection } from "./use-selection.ts";

import styles from "./live-plan.module.css";

const SLATE: StageLook = {
  backdrop: "#14181d",
  cutEdge: "#0c0f12",
  ground: "sweep",
  cloth: "#14181d",
  line: null,
  followsSky: false,
  shadow: 0.4,
  clay: null,
  isRoofed: true,
};

export function LivePlan(): ReactNode {
  const prototype = usePrototype({ isSunny: true, room: "Living room" });
  const { plan, booth, setFurnished, isFurnished } = prototype;
  const [isSwapped, setIsSwapped] = useState(false);
  const { selected, piece, select, move, turn, remove } = useSelection(prototype);
  const shot = useMemo(() => shotOfHome(plan, [0, 1, 0.1], 40, EVEN_INSET), [plan]);
  const seen = { ...prototype, leave: () => setIsSwapped(false) };
  const swapTo = isSwapped ? "Make the plan big" : "Make the view big";

  useShortcuts({
    " ": () => setIsSwapped(!isSwapped),
    f: () => setFurnished(!isFurnished),
    p: () => booth.current?.takePhoto(),
    r: turn,
    delete: remove,
  });

  return (
    <PrototypeFrame
      prototype={prototype}
      seen={seen}
      skin={isSwapped ? `${styles["root"]} ${styles["swapped"]}` : styles["root"]}
      look={SLATE}
      shot={shot}
    >
      <PlanBoard prototype={prototype} selected={selected} onSelect={select} onMovePiece={move} />
      <button
        type="button"
        className={styles["swap"]}
        aria-label={swapTo}
        title={`${swapTo} (Space)`}
        onClick={() => setIsSwapped(!isSwapped)}
      >
        <Glyph name="swap" size={16} />
      </button>
      <Facts prototype={prototype} />
      {piece && <PieceTools piece={piece} onTurn={turn} onRemove={remove} />}
      <Tools prototype={prototype} />
    </PrototypeFrame>
  );
}
