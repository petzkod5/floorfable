import { useState } from "react";
import type { ReactNode } from "react";

import { stayOnEscape } from "../../stay-on-escape.ts";
import { takeFocus } from "../../take-focus.ts";

export function ClearButton({ onClear }: { onClear: () => void }): ReactNode {
  const [question, setQuestion] = useState<"unasked" | "asked" | "kept">("unasked");
  return question === "asked" ? (
    <div
      ref={stayOnEscape(() => setQuestion("kept"))}
      className="sure"
      role="group"
      aria-label="Delete this conversation?"
    >
      <button type="button" className="danger" onClick={onClear}>
        Delete conversation
      </button>
      <button ref={takeFocus} type="button" className="link" onClick={() => setQuestion("kept")}>
        Keep
      </button>
    </div>
  ) : (
    <button
      ref={question === "kept" ? takeFocus : null}
      type="button"
      className="link"
      onClick={() => setQuestion("asked")}
    >
      Start over
    </button>
  );
}
