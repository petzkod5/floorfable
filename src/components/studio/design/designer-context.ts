import { createContext, useContext } from "react";

import type { DesigningControl } from "./use-designing.ts";

export const DesignerContext = createContext<DesigningControl | null>(null);

export function useDesigner(): DesigningControl {
  const designer = useContext(DesignerContext);
  if (!designer) {
    throw new Error("There is no designer around this part of the studio.");
  }
  return designer;
}
