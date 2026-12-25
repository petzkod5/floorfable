import { useRef } from "react";
import type { ReactNode } from "react";

import { asShown } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { RemoveIcon, TurnLeftIcon, TurnRightIcon } from "../../Icons.tsx";
import { useFocusHeir } from "../../use-focus-heir.ts";
import { TO_TURN_HANDLE } from "./mark-held.ts";
import { PieceShape } from "./PieceMark.tsx";
import { viewBoxOf } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";
import { EIGHTH_TURN } from "./use-hand-keys.ts";
import type { Hand } from "./use-hand.ts";

type PieceInHandProps = { hand: Hand; floor: FloorToArrange; scale: PlanScale };
type ToolProps = { label: string; keyName: string; shortcut: string; Icon: () => ReactNode; onUse: () => void };

const HANDLE = 8;
const REACH_OF_HANDLE = 15;

export function PieceInHand({ hand, floor, scale }: PieceInHandProps): ReactNode {
  const { piece, marks, turn, remove } = hand;
  if (!piece) {
    return null;
  }
  const { type, width, depth } = asShown(piece, floor);
  const pixel = 1 / scale.pixelsPerMeter;
  const handle = depth / 2 + TO_TURN_HANDLE * pixel;
  const name = nameOf(piece);
  return (
    <>
      <svg className="plan-held" viewBox={viewBoxOf(scale)} aria-hidden="true">
        <g ref={marks.outline}>
          <g className="plan-piece">
            <PieceShape type={type} width={width} depth={depth} />
          </g>
          <line y1={depth / 2} y2={handle} />
          <rect x={-width / 2} y={-depth / 2} width={width} height={depth} />
          <circle cy={handle} r={HANDLE * pixel} />
          <circle className="plan-turn" data-grab="turn-piece" cy={handle} r={REACH_OF_HANDLE * pixel} />
        </g>
      </svg>
      <div ref={marks.tools} className="plan-tools" role="group" aria-label={`Change the ${name}`}>
        <PieceTool label="Turn left" keyName="," shortcut="," Icon={TurnLeftIcon} onUse={() => turn(EIGHTH_TURN)} />
        <PieceTool label="Turn right" keyName="." shortcut="." Icon={TurnRightIcon} onUse={() => turn(-EIGHTH_TURN)} />
        <PieceTool label="Remove" keyName="Del" shortcut="Delete" Icon={RemoveIcon} onUse={remove} />
      </div>
    </>
  );
}

function PieceTool({ label, keyName, shortcut, Icon, onUse }: ToolProps): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, ".plan-board");
  return (
    <button ref={button} type="button" aria-label={label} aria-keyshortcuts={shortcut} onClick={onUse}>
      <Icon />
      <span className="tip" aria-hidden="true">
        {label} <kbd>{keyName}</kbd>
      </span>
    </button>
  );
}
