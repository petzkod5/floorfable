import type { ReactNode } from "react";

export function FocusedHeading({ children }: { children: ReactNode }): ReactNode {
  return (
    <h2 ref={takeFocus} tabIndex={-1}>
      {children}
    </h2>
  );
}

function takeFocus(heading: HTMLHeadingElement | null): void {
  heading?.focus();
}
