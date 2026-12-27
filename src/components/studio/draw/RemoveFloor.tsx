import { useState } from "react";
import type { ReactNode } from "react";

import type { DrawingControl } from "./use-drawing.ts";

export function RemoveFloor({ drawing, name }: { drawing: DrawingControl; name: string }): ReactNode {
  const [isAsking, setIsAsking] = useState(false);
  const { floor, perform } = drawing;
  if (!isAsking) {
    return (
      <div className="draw-buttons">
        <button type="button" onClick={() => setIsAsking(true)}>
          Remove this floor
        </button>
      </div>
    );
  }
  return (
    <div className="draw-buttons" role="group" aria-label={`Remove ${name}?`}>
      <span role="status">Remove {name} with its furniture, paint and stairs?</span>
      <button
        type="button"
        onClick={() => {
          perform({ name: "remove-floor", input: { floor } }, `Removed ${name}`);
        }}
      >
        Remove
      </button>
      <button type="button" onClick={() => setIsAsking(false)}>
        Keep
      </button>
    </div>
  );
}
