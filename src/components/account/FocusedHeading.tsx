import type { ReactNode } from "react";

import { takeFocus } from "../take-focus.ts";

export function FocusedHeading({ children }: { children: ReactNode }): ReactNode {
  return (
    <h2 ref={takeFocus} tabIndex={-1}>
      {children}
    </h2>
  );
}
