import type { ReactNode, SubmitEvent } from "react";

import styles from "./form.module.css";

export function SignInForm({ children }: { children: ReactNode }): ReactNode {
  return (
    <form className={styles["form"]} onSubmit={stayHere}>
      {children}
    </form>
  );
}

function stayHere(event: SubmitEvent<HTMLFormElement>): void {
  event.preventDefault();
}
