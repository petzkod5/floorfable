import Link from "next/link";
import type { ReactNode } from "react";

import type { JoinRefusal } from "../../lib/access-rules.ts";
import { JOIN_REFUSALS } from "../../lib/auth-messages.ts";
import { withNext } from "../../lib/redirect.ts";

export function JoinRefused({ refusal, next }: { refusal: JoinRefusal; next: string }): ReactNode {
  const { title, text } = JOIN_REFUSALS[refusal];
  return (
    <div className="account-message">
      <h2>{title}</h2>
      <p>{text}</p>
      <p className="account-links">
        <Link href={withNext("/login?form=open", next)}>Sign in</Link>
      </p>
    </div>
  );
}
