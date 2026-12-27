import type { ReactNode } from "react";

import { AssistantIcon } from "../assistant/AssistantIcon.tsx";
import type { FableOpener } from "../use-fable-opener.ts";

type StartRowProps = { busy: boolean; opener: FableOpener };

export function StartRow({ busy, opener }: StartRowProps): ReactNode {
  return (
    <button type="button" className="menu-row" disabled={busy} onClick={() => opener.startWithAssistant()}>
      <AssistantIcon />
      <span>
        Start with the assistant
        <small>No floor plan? Say what you wish for, and the assistant draws a home with you.</small>
      </span>
    </button>
  );
}
