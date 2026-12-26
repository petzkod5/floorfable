import Link from "next/link";
import type { ReactNode } from "react";

import type { Answer, SignInRefusal } from "../../lib/access-rules.ts";
import { BLOCKED, explainErrorCode } from "../../lib/auth-messages.ts";
import { FocusedHeading } from "./FocusedHeading.tsx";

const NEXT_STEPS: Record<Answer<SignInRefusal>, string | null> = {
  yes: "You've been signed out everywhere. Sign in with your new password.",
  UNCONFIRMED: "Sign in with the password you just chose. Any password you chose before no longer works.",
  BLOCKED: explainErrorCode("BLOCKED"),
  PAUSED: explainErrorCode("PAUSED"),
};

export function PasswordChosen({ answer }: { answer: Answer<SignInRefusal> }): ReactNode {
  return (
    <div className="account-message" role="status">
      <FocusedHeading>{answer === "UNCONFIRMED" ? "Your account is ready" : "Password changed"}</FocusedHeading>
      <p>{NEXT_STEPS[answer]}</p>
      {answer !== BLOCKED && <Link href="/login">Sign in</Link>}
    </div>
  );
}
