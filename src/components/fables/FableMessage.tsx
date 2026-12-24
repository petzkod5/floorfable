import type { ReactNode } from "react";

export function FableMessage({ text, isProblem }: { text: string; isProblem: boolean }): ReactNode {
  return (
    <p className={isProblem ? "menu-message problem" : "menu-message"} role={isProblem ? "alert" : "status"}>
      {text}
    </p>
  );
}
