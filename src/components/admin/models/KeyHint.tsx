import type { ReactNode } from "react";

import { useSingleKeys } from "../../single-keys.ts";

export function KeyHint({ children }: { children: ReactNode }): ReactNode {
  return useSingleKeys() ? <kbd aria-hidden="true">{children}</kbd> : null;
}
