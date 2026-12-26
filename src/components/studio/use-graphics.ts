import { useState } from "react";

import { findTrouble } from "../stage/graphics.ts";
import type { Graphics, Trouble } from "../stage/graphics.ts";
import type { Homes } from "./use-homes.ts";

export function useGraphics({ mode, changeMode }: Homes): Graphics {
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [isShown, setIsShown] = useState(false);
  return {
    trouble,
    isLoading: trouble === null && !isShown,
    onShow: setIsShown,
    onFail: () => setTrouble(findTrouble()),
    onTryAgain: () => setTrouble(null),
    onOpenPlan: mode === "plan" ? null : () => changeMode("plan"),
  };
}
