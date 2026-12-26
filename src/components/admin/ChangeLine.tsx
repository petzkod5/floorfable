import type { ReactNode, Ref } from "react";

import type { ChangeNote } from "./use-person-change.ts";

type ChangeLineProps = { ref?: Ref<HTMLParagraphElement>; note: ChangeNote | null };

export function ChangeLine({ ref, note }: ChangeLineProps): ReactNode {
  return (
    <p
      ref={ref}
      className="desk-done"
      role="status"
      tabIndex={-1}
      data-problem={note?.isProblem === true ? true : undefined}
    >
      {note?.text}
    </p>
  );
}
