import Link from "next/link";
import type { ReactNode } from "react";

import { withNext } from "../../lib/redirect.ts";
import { EmailMayTakeTime } from "./EmailMayTakeTime.tsx";

export function OneMoreStep({ next }: { next: string }): ReactNode {
  return (
    <div className="account-message">
      <h2>One more step</h2>
      <p>
        To show that the account is yours, choose a password through the link in our next email. It replaces the one you
        chose when you signed up.
      </p>
      <EmailMayTakeTime />
      <p className="account-links">
        <Link href="/forgot-password">Ask again</Link>
        <Link href={withNext("/login", next)}>Sign in</Link>
      </p>
    </div>
  );
}
