import type { ReactNode } from "react";

import { optionToward, placeOnWheel, wedgeOutline } from "../../../lib/action-wheel.ts";
import { ACTIONS } from "./actions.ts";
import type { Action } from "./actions.ts";
import { useWheelPush } from "./use-wheel-push.ts";

const RING = { inner: 62, outer: 134 };
const ROUNDED = { inner: RING.inner + 4, outer: RING.outer - 4 };
const SEEN_FROM = 6;

export function ActionWheel({ onLetGo }: { onLetGo: (action: Action | null) => void }): ReactNode {
  const push = useWheelPush(ACTIONS.length, (option) => onLetGo(actionAt(option)));
  const chosen = actionAt(optionToward(push, ACTIONS.length));
  const heading = (Math.atan2(push.x, -push.y) * 180) / Math.PI;
  const isPushed = Math.hypot(push.x, push.y) > SEEN_FROM;
  return (
    <div className="wheel-layer">
      <div className="action-wheel" role="group" aria-label="Actions">
        <svg viewBox="-150 -150 300 300" aria-hidden="true">
          <circle className="wheel-track" r={(RING.inner + RING.outer) / 2} strokeWidth={RING.outer - RING.inner} />
          <circle className="wheel-ticks" r="143" pathLength="720" />
          {ACTIONS.map((action, index) => (
            <path
              key={action.label}
              className={action === chosen ? "wheel-wedge chosen" : "wheel-wedge"}
              d={wedgeOutline(index, ACTIONS.length, ROUNDED)}
            />
          ))}
          <circle className="wheel-center" r={RING.inner - 8} />
          {isPushed && (
            <path className="wheel-needle" d="M -7 -53 L 0 -61 L 7 -53 Z" transform={`rotate(${heading})`} />
          )}
        </svg>
        {ACTIONS.map((action, index) => (
          <WheelLabel key={action.label} action={action} index={index} isChosen={action === chosen} />
        ))}
        <p className="wheel-hub">{chosen ? chosen.detail : "Push toward an action"}</p>
      </div>
      <p className="wheel-key" role="status">
        <kbd>E</kbd> {chosen ? `Let go to ${chosen.label.toLowerCase()}` : "Let go to cancel"}
      </p>
    </div>
  );
}

function WheelLabel({ action, index, isChosen }: { action: Action; index: number; isChosen: boolean }): ReactNode {
  const { x, y } = placeOnWheel(index, ACTIONS.length);
  return (
    <span
      className={isChosen ? "wheel-action chosen" : "wheel-action"}
      style={{ translate: `calc(${x}px - 50%) calc(${y}px - 50%)` }}
    >
      <action.Icon />
      {action.label}
    </span>
  );
}

function actionAt(option: number | null): Action | null {
  return option === null ? null : (ACTIONS[option] ?? null);
}
