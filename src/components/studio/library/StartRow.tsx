import type { ReactNode } from "react";

import { AssistantIcon } from "../assistant/AssistantIcon.tsx";
import { DrawIcon } from "../draw/DrawIcon.tsx";

type StartRowProps = { busy: boolean; onDraw: () => void; onAsk: () => void };

export function StartRow({ busy, onDraw, onAsk }: StartRowProps): ReactNode {
  return (
    <>
      <button type="button" className="menu-row" disabled={busy} onClick={onDraw}>
        <DrawIcon />
        <span>
          Start from scratch
          <small>Draw rooms on an empty sheet, or begin with a small home and change it.</small>
        </span>
      </button>
      <button type="button" className="menu-row" disabled={busy} onClick={onAsk}>
        <AssistantIcon />
        <span>
          Start with the assistant
          <small>No floor plan? Say what you wish for, and the assistant draws a home with you.</small>
        </span>
      </button>
    </>
  );
}
