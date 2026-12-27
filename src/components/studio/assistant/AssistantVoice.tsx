import type { ReactNode } from "react";

import type { Said } from "./chat-state.ts";

export function AssistantVoice({ said: { words, count } }: { said: Said }): ReactNode {
  return (
    <div className="sr-only" role="status">
      {count > 0 && <p key={count}>{words}</p>}
    </div>
  );
}
