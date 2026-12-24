import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { ChevronIcon } from "../../Icons.tsx";

type MenuViewProps = { title: string; onBack: () => void; children: ReactNode };

export function MenuView({ title, onBack, children }: MenuViewProps): ReactNode {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <>
      <header className="menu-head">
        <button type="button" aria-label="Back to the menu" onClick={onBack}>
          <ChevronIcon />
        </button>
        <h2 ref={heading} tabIndex={-1}>
          {title}
        </h2>
      </header>
      {children}
    </>
  );
}
