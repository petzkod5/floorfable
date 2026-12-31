import { memo, useState } from "react";
import type { ReactNode } from "react";

type KeptWhenHiddenProps = { isShown: boolean; children: ReactNode };

export const KeptWhenHidden = memo<KeptWhenHiddenProps>(KeptWhenHiddenView, staysHidden);

function KeptWhenHiddenView({ isShown, children }: KeptWhenHiddenProps): ReactNode {
  const [isBuilt, setIsBuilt] = useState(isShown);
  if (isShown && !isBuilt) {
    setIsBuilt(true);
  }
  return isBuilt && <group visible={isShown}>{children}</group>;
}

function staysHidden(before: KeptWhenHiddenProps, now: KeptWhenHiddenProps): boolean {
  return !before.isShown && !now.isShown;
}
