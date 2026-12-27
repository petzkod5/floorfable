import type { ReactNode } from "react";

import { useDesigner } from "./designer-context.ts";

export function PreviewChoice(): ReactNode {
  const { reminders, keep, discard } = useDesigner();
  return (
    <>
      {reminders > 0 && (
        <strong key={reminders} className="reminder" role="alert">
          Keep or discard this design before you change anything.
        </strong>
      )}
      <button type="button" className="quiet keep" onClick={keep}>
        Keep design
      </button>
      <button type="button" className="quiet" onClick={discard}>
        Discard
      </button>
    </>
  );
}
