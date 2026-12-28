import type { ReactNode } from "react";

import { asShown } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { DuplicateIcon, RemoveIcon, SwapIcon, TurnLeftIcon, TurnRightIcon } from "../../Icons.tsx";
import { isPointed } from "../../keys.ts";
import { TO_TURN_HANDLE } from "./mark-held.ts";
import { PieceShape } from "./PieceMark.tsx";
import { viewBoxOf } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";
import { classOf } from "./shapes.ts";
import { EIGHTH_TURN } from "./use-hand-keys.ts";
import type { Hand } from "./use-hand.ts";
import type { NewPiece } from "./use-new-piece.ts";

type PieceInHandProps = { hand: Hand; floor: FloorToArrange; scale: PlanScale; units: Units };
type ToolProps = {
  label: string;
  keyName?: string;
  shortcut?: string;
  Icon: () => ReactNode;
  onUse: (isPointed: boolean) => void;
};

const HANDLE = 8;
const REACH_OF_HANDLE = 15;

export function PieceInHand({ hand, floor, scale, units }: PieceInHandProps): ReactNode {
  const { piece, marks, turn, remove, duplicate, swap } = hand;
  if (!piece) {
    return <NewPieceMark newPiece={hand.newPiece} scale={scale} />;
  }
  const shown = asShown(piece, floor);
  const { depth } = shown;
  const pixel = 1 / scale.pixelsPerMeter;
  const handle = depth / 2 + TO_TURN_HANDLE * pixel;
  const name = nameOf(piece, units);
  return (
    <>
      <svg className="plan-held" viewBox={viewBoxOf(scale)} aria-hidden="true">
        <g ref={marks.outline}>
          <HeldShape piece={shown} />
          <line y1={depth / 2} y2={handle} />
          <path className="plan-cross" d={crossOver(shown)} />
          <circle cy={handle} r={HANDLE * pixel} />
          <circle className="plan-turn" data-grab="turn-piece" cy={handle} r={REACH_OF_HANDLE * pixel} />
        </g>
      </svg>
      <div ref={marks.tools} className="plan-tools" role="group" aria-label={`Change the ${name}`}>
        <PieceTool
          label="Turn left"
          keyName=","
          shortcut=","
          Icon={TurnLeftIcon}
          onUse={(byPointer) => turn(EIGHTH_TURN, byPointer)}
        />
        <PieceTool
          label="Turn right"
          keyName="."
          shortcut="."
          Icon={TurnRightIcon}
          onUse={(byPointer) => turn(-EIGHTH_TURN, byPointer)}
        />
        <PieceTool label="Duplicate" Icon={DuplicateIcon} onUse={duplicate} />
        <PieceTool label="Swap" Icon={SwapIcon} onUse={swap} />
        <PieceTool label="Remove" keyName="Del" shortcut="Delete" Icon={RemoveIcon} onUse={remove} />
      </div>
    </>
  );
}

function NewPieceMark({ newPiece: { shown, outline }, scale }: { newPiece: NewPiece; scale: PlanScale }): ReactNode {
  return (
    shown && (
      <svg className="plan-held" viewBox={viewBoxOf(scale)} aria-hidden="true">
        <g ref={outline}>
          <HeldShape piece={shown} />
          <path className="plan-cross" d={crossOver(shown)} />
        </g>
      </svg>
    )
  );
}

function crossOver({ width, depth }: ShownPiece): string {
  const [x, z] = [width / 2, depth / 2];
  return `M${-x} ${-z}L${x} ${z}M${x} ${-z}L${-x} ${z}`;
}

function HeldShape({ piece }: { piece: ShownPiece }): ReactNode {
  const { type, width, depth } = piece;
  return (
    <>
      <g className={classOf(piece)}>
        <PieceShape type={type} width={width} depth={depth} />
      </g>
      <rect x={-width / 2} y={-depth / 2} width={width} height={depth} />
    </>
  );
}

function PieceTool({ label, keyName, shortcut, Icon, onUse }: ToolProps): ReactNode {
  return (
    <button
      type="button"
      aria-label={label}
      aria-keyshortcuts={shortcut}
      onClick={({ nativeEvent }) => onUse(isPointed(nativeEvent))}
    >
      <Icon />
      <span className="tip" aria-hidden="true">
        {label} {keyName !== undefined && <kbd>{keyName}</kbd>}
      </span>
    </button>
  );
}
