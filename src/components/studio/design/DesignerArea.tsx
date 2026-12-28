import type { ReactNode } from "react";

import { DesignerContext } from "./designer-context.ts";
import { useDesigning } from "./use-designing.ts";
import type { DesigningOptions } from "./use-designing.ts";

export function DesignerArea({ children, ...options }: DesigningOptions & { children: ReactNode }): ReactNode {
  return <DesignerContext value={useDesigning(options)}>{children}</DesignerContext>;
}
