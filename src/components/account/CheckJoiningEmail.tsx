import Link from "next/link";
import type { ReactNode } from "react";

import { withNext } from "../../lib/redirect.ts";
import { authClient } from "./auth-client.ts";
import { CheckEmail } from "./CheckEmail.tsx";

type CheckJoiningEmailProps = { sentTo: string; isCreating: boolean; next: string; onBack: () => void };

export function CheckJoiningEmail({ sentTo, isCreating, next, onBack }: CheckJoiningEmailProps): ReactNode {
  const address = <strong>{sentTo}</strong>;
  return (
    <CheckEmail
      onResend={async () => authClient.sendVerificationEmail({ email: sentTo, callbackURL: withNext("/login", next) })}
      onBack={onBack}
    >
      {isCreating ? (
        <>
          Check {address} for the next step. If you already have an account,{" "}
          <Link href={withNext("/login", next)}>sign in</Link> instead.
        </>
      ) : (
        <>This account isn&apos;t confirmed yet. To finish joining, open the link in our email to {address}.</>
      )}
    </CheckEmail>
  );
}
