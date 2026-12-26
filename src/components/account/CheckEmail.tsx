"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import type { AuthCall } from "./auth-client.ts";
import { AuthProblem } from "./AuthProblem.tsx";
import { EmailMayTakeTime } from "./EmailMayTakeTime.tsx";
import { FocusedHeading } from "./FocusedHeading.tsx";
import { useAuthAttempt } from "./use-auth-attempt.ts";

type CheckEmailProps = { children: ReactNode; onResend: AuthCall; onBack: () => void };

export function CheckEmail({ children, onResend, onBack }: CheckEmailProps): ReactNode {
  const [wasResent, setWasResent] = useState(false);
  const { working, problem, attempt } = useAuthAttempt();

  async function resend(): Promise<void> {
    if (working) {
      return;
    }
    const failure = await attempt(onResend);
    setWasResent(failure === null);
  }

  return (
    <div className="account-message" role="status">
      <FocusedHeading>Check your email</FocusedHeading>
      <p>{children}</p>
      <EmailMayTakeTime />
      <AuthProblem problem={problem} />
      {wasResent && (
        <p>Request received. We only send a few emails an hour, so if no new one comes, use the last one you got.</p>
      )}
      <p className="account-links">
        <button
          type="button"
          className="link"
          aria-disabled={working}
          onClick={() => {
            void resend();
          }}
        >
          Send it again
        </button>
        <button type="button" className="link" onClick={onBack}>
          Use a different email
        </button>
      </p>
    </div>
  );
}
